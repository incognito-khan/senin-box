import { NextResponse } from "next/server";
import { contaboStorage } from "@/lib/contaboStorage";

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const fileName = formData.get("fileName");
    if (!file || !fileName) return NextResponse.json({ error: "file and fileName required" }, { status: 400 });
    const result = await contaboStorage.uploadFile(file, fileName);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
