/**
 * Whether viewer may receive target's live location (Redis / map).
 * Assumes viewer and target are different users; friendship is checked by caller.
 */
function canReceiveLocationFrom(targetUser, viewerId) {
  const mode = targetUser.locationSharing?.mode || "friends";
  const selected = targetUser.locationSharing?.selectedUsers || [];
  const vid = String(viewerId);

  if (mode === "ghost") return false;
  if (mode === "selected") {
    return selected.some((id) => String(id) === vid);
  }
  return true;
}

module.exports = { canReceiveLocationFrom };
