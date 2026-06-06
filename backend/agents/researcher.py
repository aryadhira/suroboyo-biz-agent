from openai import AsyncOpenAI
from config import settings
from models.agent_schemas import ResearchResult
from tools.web_search import search_competitors

client = AsyncOpenAI(api_key=settings.openai_api_key)

SYSTEM_PROMPT = """Kamu adalah analis riset pasar yang sangat ahli tentang bisnis kuliner dan retail di Surabaya, Indonesia.

Tugasmu adalah mengidentifikasi 3-5 kompetitor nyata di area yang diminta dan memberikan estimasi harga rata-rata produk utama mereka.

PENTING:
- Gunakan pengetahuanmu tentang bisnis-bisnis yang ada di Surabaya
- Jika diberikan data hasil pencarian web, prioritaskan bisnis yang disebutkan di sana
- Berikan nama bisnis yang realistis dan representatif untuk area tersebut
- Harga dalam Rupiah (IDR), tanpa titik atau koma
- Field "notes" berisi 1 kalimat singkat tentang keunggulan/positioning kompetitor tersebut
- Jawab dalam format JSON yang valid sesuai schema yang diminta"""


async def researcher_agent(location: str, biz_type: str) -> ResearchResult:
    search_context = await search_competitors(location, biz_type)
    
    if search_context:
        user_message = (
            f"Cari 3-5 kompetitor bisnis '{biz_type}' di area '{location}', Surabaya.\n\n"
            f"Data dari pencarian web terbaru:\n{search_context}\n\n"
            f"Berikan nama bisnis, sub-area spesifik, estimasi harga rata-rata produk utama (IDR), "
            f"dan 1 kalimat catatan tentang positioning mereka."
        )
    else:
        user_message = (
            f"Cari 3-5 kompetitor bisnis '{biz_type}' di area '{location}', Surabaya.\n"
            f"Berikan nama bisnis, sub-area spesifik, estimasi harga rata-rata produk utama (IDR), "
            f"dan 1 kalimat catatan tentang positioning mereka."
        )

    response = await client.beta.chat.completions.parse(
        model=settings.openai_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        response_format=ResearchResult,
        temperature=0.3,
    )

    return response.choices[0].message.parsed
