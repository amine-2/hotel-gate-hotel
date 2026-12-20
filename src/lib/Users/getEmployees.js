import { supabase } from "../supabase";

// Role priority order
const ROLE_ORDER = {
  owner: 1,
  website_admin: 2,
  hotel_manager: 3,
  hr: 4,
  hotel_website_admin: 5,
};

export async function getEmployees(hotelId) {
  // 1. Fetch non-deleted profiles for this hotel
  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select(`
      id,
      full_name,
      avatar_url,
      status,
      role
    `)
    .eq("hotel_id", hotelId)
    .neq("status", "deleted");

  // 2. Fetch roles
  const { data: roles, error: roleError } = await supabase
    .from("roles")
    .select(`
      id,
      name,
      value
    `);

  if (profileError || roleError) {
    console.error(
      "Error fetching employees:",
      profileError || roleError
    );
    return [];
  }

  // 3. Role map
  const roleMap = Object.fromEntries(
    roles.map((r) => [r.value, r])
  );

  // 4. Enrich data
  const enriched = profiles.map((emp) => {
    let avatarUrl = emp.avatar_url;

    const isAlreadyUrl = avatarUrl?.startsWith("http");

    if (avatarUrl && !isAlreadyUrl) {
      const { data } = supabase
        .storage
        .from("avatars")
        .getPublicUrl(avatarUrl);

      avatarUrl = data.publicUrl;
    }

    return {
      ...emp,
      avatar_url: avatarUrl || null,
      roleData: roleMap[emp.role] || null,
    };
  });

  // 5. Sort by role priority, then name
  return enriched.sort((a, b) => {
    const aRank = ROLE_ORDER[a.role] ?? 999;
    const bRank = ROLE_ORDER[b.role] ?? 999;

    if (aRank !== bRank) {
      return aRank - bRank;
    }

    return (a.full_name || "").localeCompare(
      b.full_name || ""
    );
  });
}