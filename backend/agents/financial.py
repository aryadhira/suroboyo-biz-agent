from openai import AsyncOpenAI
from config import settings
from models.agent_schemas import ResearchResult, FinancialResult

client = AsyncOpenAI(api_key=settings.openai_api_key)

SYSTEM_PROMPT = """Kamu adalah konsultan keuangan bisnis UMKM dan F&B Indonesia yang berpengalaman.

Tugasmu adalah menganalisis data kompetitor dan memberikan rekomendasi strategi harga yang kompetitif.

Panduan perhitungan standar F&B Indonesia:
- HPP (Harga Pokok Produksi) idealnya 30-40% dari harga jual
- Target margin bersih 20-35% setelah biaya operasional
- Pertimbangkan daya beli target market (mahasiswa/umum) di area tersebut

PENTING:
- Semua harga dalam Rupiah (IDR), berupa integer tanpa pemisah
- margin_pct adalah persentase margin kotor (0-100)
- Field "notes" berisi rekomendasi strategi pricing dalam 1-2 kalimat
- Jawab dalam format JSON yang valid sesuai schema yang diminta"""


def _format_competitors(research: ResearchResult) -> str:
    lines = ["Data kompetitor yang ditemukan:\n"]
    for i, c in enumerate(research.competitors, 1):
        lines.append(
            f"{i}. {c.name} ({c.area})\n"
            f"   Harga rata-rata: Rp {c.avg_price:,}\n"
            f"   Catatan: {c.notes}"
        )
    return "\n".join(lines)


async def financial_agent(research: ResearchResult, biz_type: str) -> FinancialResult:
    competitor_text = _format_competitors(research)

    user_message = (
        f"Jenis bisnis: {biz_type}\n\n"
        f"{competitor_text}\n\n"
        f"Berdasarkan data di atas, hitung:\n"
        f"1. Rata-rata harga pasar kompetitor\n"
        f"2. Rekomendasi harga jual produk utama kita\n"
        f"3. Estimasi HPP (target 35% dari harga jual)\n"
        f"4. Margin kotor dalam persen\n"
        f"5. Catatan strategi pricing singkat"
    )

    response = await client.beta.chat.completions.parse(
        model=settings.openai_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        response_format=FinancialResult,
        temperature=0.2,
    )

    return response.choices[0].message.parsed
