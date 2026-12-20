import { supabase } from "../supabase";

export async function deleteEmployee(id) {
  const { error } = await supabase
    .from("profiles")
    .update({
      status: "deleted",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) throw error;
}