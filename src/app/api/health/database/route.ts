import { connectToDatabase } from "@/lib/database/connect";

export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404, headers });
  }

  try {
    const mongoose = await connectToDatabase();
    const database = mongoose.connection
      .getClient()
      .db(mongoose.connection.name);
    await database.command({ ping: 1 }, { timeoutMS: 5_000 });
    return Response.json({ data: { status: "ok" } }, { headers });
  } catch {
    return Response.json(
      {
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "The app could not ping MongoDB.",
        },
      },
      { status: 503, headers },
    );
  }
}
