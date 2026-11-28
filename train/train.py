"""QLoRA (Unsloth) による Qwen2.5-1.5B-Instruct ファインチューニング。

USI 局面→最善手の jsonl 学習データを教師データとし、指し手生成を学習する。
実行には GPU + Unsloth が必要。未導入環境ではスクリプト構成のみを提供する。
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:
    from unsloth import FastLanguageModel
    from unsloth.chat_templates import get_chat_template
    import torch
    from transformers import TrainingArguments
    from trl import SFTTrainer
    from datasets import Dataset
except ImportError as exc:
    print(f"Unsloth/transformers が未導入です: {exc}")
    print("GPU 環境で `pip install unsloth` 後、再実行してください。")
    sys.exit(1)


def load_jsonl(path: Path) -> list[dict]:
    records = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                records.append(json.loads(line))
    return records


def format_record(record: dict) -> str:
    """1レコードを instruction/response 形式のテキストに変換。"""
    moves = ", ".join(record["legal_moves"])
    return (
        "あなたは将棋AIです。以下の将棋局面で、合法手の中から最善手を1手 USI 形式で出力してください。\n"
        "出力は USI 形式の指し手のみ（例: 7g7f、3c3d+、7h7i+）。余計な文字、日本語、解説は一切含めないでください。\n"
        f"局面 (SFEN): {record['sfen']}\n"
        f"手番: {record['turn']}\n"
        f"合法手: {moves}\n"
        f"bestmove: {record['best_move']}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="将棋AI QLoRA ファインチューニング")
    parser.add_argument("--model", default="Qwen/Qwen2.5-1.5B-Instruct", help="ベースモデル")
    parser.add_argument("--train", default="train/data/train.jsonl", help="学習データ")
    parser.add_argument("--valid", default="train/data/valid.jsonl", help="検証データ")
    parser.add_argument("--out", default="model/shogi-qwen-1.5b", help="出力ディレクトリ")
    parser.add_argument("--epochs", type=int, default=3, help="エポック数")
    parser.add_argument("--batch-size", type=int, default=4, help="バッチサイズ")
    parser.add_argument("--lr", type=float, default=2e-4, help="学習率")
    parser.add_argument("--max-seq-length", type=int, default=1024, help="最大シーケンス長")
    parser.add_argument("--lora-r", type=int, default=16, help="LoRA rank")
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    train_path = root / args.train
    valid_path = root / args.valid
    out_path = root / args.out
    out_path.mkdir(parents=True, exist_ok=True)

    train_records = load_jsonl(train_path)
    valid_records = load_jsonl(valid_path)

    train_texts = [format_record(r) for r in train_records]
    valid_texts = [format_record(r) for r in valid_records]

    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=args.model,
        max_seq_length=args.max_seq_length,
        dtype=None,
        load_in_4bit=True,
    )

    tokenizer = get_chat_template(
        tokenizer,
        chat_template="qwen-2.5",
    )

    model = FastLanguageModel.get_peft_model(
        model,
        r=args.lora_r,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj",
                        "gate_proj", "up_proj", "down_proj"],
        lora_alpha=args.lora_r,
        lora_dropout=0,
        bias="none",
        use_gradient_checkpointing="unsloth",
        random_state=42,
    )

    train_dataset = Dataset.from_list([{"text": t} for t in train_texts])
    valid_dataset = Dataset.from_list([{"text": t} for t in valid_texts])

    def tokenize(example):
        return tokenizer(
            example["text"],
            truncation=True,
            max_length=args.max_seq_length,
            padding="max_length",
        )

    train_dataset = train_dataset.map(tokenize, batched=True)
    valid_dataset = valid_dataset.map(tokenize, batched=True)

    trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=train_dataset,
        eval_dataset=valid_dataset,
        dataset_text_field="text",
        max_seq_length=args.max_seq_length,
        args=TrainingArguments(
            per_device_train_batch_size=args.batch_size,
            gradient_accumulation_steps=4,
            warmup_steps=10,
            num_train_epochs=args.epochs,
            learning_rate=args.lr,
            fp16=not torch.cuda.is_bf16_supported(),
            bf16=torch.cuda.is_bf16_supported(),
            logging_steps=10,
            eval_strategy="epoch",
            save_strategy="epoch",
            output_dir=str(out_path),
            report_to="none",
        ),
    )

    trainer.train()

    # 量子化済みモデル + GGUF 書き出し用ベースを保存
    model.save_pretrained(str(out_path))
    tokenizer.save_pretrained(str(out_path))
    print(f"モデル保存完了: {out_path}")
    print("次に scripts/quantize.sh で q4_k_m GGUF に変換し model/ へ配置してください。")


if __name__ == "__main__":
    main()
