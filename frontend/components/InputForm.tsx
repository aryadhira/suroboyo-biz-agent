"use client";

interface InputFormProps {
  onSubmit: (location: string, bizType: string) => void;
  disabled: boolean;
}

const LOCATIONS = [
  "Surabaya Pusat",
  "Surabaya Timur",
  "Surabaya Barat",
  "Surabaya Utara",
  "Surabaya Selatan",
];

const BIZ_TYPES = [
  "Coffee Shop / Kafe",
  "Warung Makan",
  "Barbershop",
  "Laundry Kiloan",
];

export default function InputForm({ onSubmit, disabled }: InputFormProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const location = (form.elements.namedItem("location") as HTMLSelectElement).value;
    const bizType = (form.elements.namedItem("bizType") as HTMLSelectElement).value;
    onSubmit(location, bizType);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 items-end">
      <div className="flex flex-col gap-1.5 flex-1">
        <label className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
          Wilayah
        </label>
        <select
          name="location"
          defaultValue="Surabaya Timur"
          disabled={disabled}
          className="bg-zinc-900 border border-zinc-700 text-zinc-100 font-mono text-sm rounded px-3 py-2 focus:outline-none focus:border-green-500 disabled:opacity-50"
        >
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5 flex-1">
        <label className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
          Jenis Bisnis
        </label>
        <select
          name="bizType"
          defaultValue="Coffee Shop / Kafe"
          disabled={disabled}
          className="bg-zinc-900 border border-zinc-700 text-zinc-100 font-mono text-sm rounded px-3 py-2 focus:outline-none focus:border-green-500 disabled:opacity-50"
        >
          {BIZ_TYPES.map((biz) => (
            <option key={biz} value={biz}>
              {biz}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={disabled}
        className="px-6 py-2 bg-green-600 hover:bg-green-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-black font-mono font-bold text-sm rounded transition-colors whitespace-nowrap flex items-center gap-2"
      >
        {disabled ? (
          <>
            <span className="inline-block w-3 h-3 border-2 border-zinc-500 border-t-zinc-300 rounded-full animate-spin" />
            Memproses...
          </>
        ) : (
          "▶ JALANKAN AGEN AI"
        )}
      </button>
    </form>
  );
}
