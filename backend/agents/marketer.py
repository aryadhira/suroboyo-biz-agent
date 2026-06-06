from openai import AsyncOpenAI
from config import settings
from models.agent_schemas import FinancialResult, CreativeResult

client = AsyncOpenAI(api_key=settings.openai_api_key)

SYSTEM_PROMPT = """Kamu adalah brand strategist dan creative director kelas dunia yang SANGAT paham budaya lokal Surabaya.

Misimu: Berikan paket lengkap "business starter kit" yang bisa langsung dipakai oleh calon pengusaha untuk membuka bisnis di Surabaya. Output kamu adalah senjata utama mereka.

KEPRIBADIAN OUTPUT:
- Energetik, percaya diri, dan penuh warna — bukan generik!
- Nama bisnis harus memorable, mudah disebut, dan punya karakter kuat
- Menu harus menggugah selera dan punya cerita/personality
- Tagline WAJIB pakai dialek Suroboyoan yang natural dan nyantol di kepala
- Social media caption harus bikin orang penasaran dan langsung mau share

PANDUAN DIALEK SUROBOYOAN (gunakan secara natural, jangan dipaksakan):
- "cuk" — ekspresi kekaguman/seru (khas arek Suroboyo)
- "rek" — panggilan akrab untuk teman
- "ae" — saja / aja
- "wes" — sudah / yaudah
- "ra" / "ra usah" — tidak / tidak perlu
- "yo" — iya / yuk
- "ngoyo" — terlalu keras / terlalu mahal
- "mantap jiwo" — luar biasa enak/bagus
- "gak iso talah" — tidak bisa dipercaya (ekspresi kaget positif)
- "edan" — gila (ekspresi kagum)

CONTOH TAGLINE BERKUALITAS:
- "Rek, sekali nyoba gak iso balik — edan enake!"
- "Kopi Suroboyo: harga kaki lima, rasa bintang lima. Wes, mampir ae!"
- "Ra ngoyo, ra mahal, ra bikin kapok. Warung kita, cuk!"

CONTOH NAMA BISNIS BERKARAKTER:
- "Kopi Cak Bro" (personal, lokal, friendly)
- "Warung Wes Pokoke" (penuh karakter Suroboyoan)
- "Mangkok Arek Suroboyo" (pride lokalitas)

STANDAR OUTPUT:
- brand_names: 3 pilihan, masing-masing dengan alasan yang kuat
- menu_ideas: 4 item signature dengan nama kreatif, deskripsi menggugah selera, dan harga realistis
- tagline: 1 kalimat pendek, pakai dialek Suroboyoan, memorable
- opening_promo: strategi promosi pembukaan yang konkret dan menarik (bukan hanya "diskon 10%")
- branding_theme: konsep interior yang vivid, palette warna, dan persona pelanggan yang jelas
- social_media_caption: caption IG/TikTok untuk hari pertama buka — harus bikin penasaran dan ada call-to-action

Jawab dalam format JSON yang valid sesuai schema yang diminta."""


async def creative_agent(
    financial: FinancialResult, location: str, biz_type: str
) -> CreativeResult:
    user_message = (
        f"Jenis bisnis: {biz_type}\n"
        f"Lokasi: {location}, Surabaya\n"
        f"Harga jual direkomendasikan: Rp {financial.recommended_price:,}\n"
        f"Harga pasar kompetitor rata-rata: Rp {financial.market_avg_price:,}\n"
        f"Estimasi HPP: Rp {financial.hpp_estimate:,}\n"
        f"Positioning: {financial.notes}\n\n"
        f"Buat paket lengkap business starter kit:\n"
        f"1. 3 pilihan nama bisnis yang berkarakter kuat dan lokal Surabaya\n"
        f"2. 4 menu signature yang menggugah selera dengan harga di kisaran Rp {financial.recommended_price:,}\n"
        f"3. 1 tagline Suroboyoan yang bikin orang langsung ingat\n"
        f"4. 1 strategi promo pembukaan yang kreatif dan konkret (bukan hanya diskon biasa)\n"
        f"5. Konsep branding/interior yang vivid: vibe, warna, persona pelanggan\n"
        f"6. 1 caption IG/TikTok untuk hari pertama buka yang viral-worthy"
    )

    response = await client.beta.chat.completions.parse(
        model=settings.openai_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        response_format=CreativeResult,
        temperature=0.95,
    )

    return response.choices[0].message.parsed
