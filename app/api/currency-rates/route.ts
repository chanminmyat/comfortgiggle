import { NextResponse } from "next/server";

export const revalidate = 3600;

export async function GET() {
  try {
    const response = await fetch(
      "https://api.frankfurter.dev/v2/providers/ecb/rates?base=USD&quotes=EUR,GBP,AUD",
      { next: { revalidate: 3600 } },
    );
    if (!response.ok) throw new Error(`Rate provider returned ${response.status}`);
    const entries = await response.json() as Array<{ quote: string; rate: number; date: string }>;
    const rates = Object.fromEntries(entries.map(({ quote, rate }) => [quote, rate]));
    return NextResponse.json({ rates, date: entries[0]?.date || "", source: "ECB reference rates via Frankfurter" }, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    console.error("Currency rate lookup failed", error);
    return NextResponse.json({ error: "Currency rates are temporarily unavailable." }, { status: 503 });
  }
}
