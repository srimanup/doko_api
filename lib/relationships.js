function relIndex(userDoc, otherUserId) {
  const id = String(otherUserId);
  return userDoc.relationships.findIndex((r) => String(r.user) === id);
}

function getRel(userDoc, otherUserId) {
  const i = relIndex(userDoc, otherUserId);
  if (i === -1) return null;
  return userDoc.relationships[i];
}

function acceptedFriendIds(userDoc) {
  return userDoc.relationships
    .filter((r) => r.status === "accepted")
    .map((r) => String(r.user));
}

module.exports = { relIndex, getRel, acceptedFriendIds };
