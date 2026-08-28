export async function getStats() {
  const res = await fetch('/api/dashboard/stats');
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function getClientProfile(clientId = 1) {
  const res = await fetch(`/api/clients/profile?clientId=${clientId}`);
  if (!res.ok) throw new Error('Failed to fetch profile');
  return res.json();
}

export async function upgradeClientProfile(tier, clientId = 1) {
  const res = await fetch('/api/clients/upgrade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId, tier })
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed to upgrade profile');
  }
  return res.json();
}

export async function getProperties(clientId = 1) {
  const res = await fetch(`/api/properties?clientId=${clientId}`);
  if (!res.ok) throw new Error('Failed to fetch properties');
  return res.json();
}

export async function addProperty(propertyData) {
  const res = await fetch('/api/properties', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(propertyData)
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed to add property');
  }
  return res.json();
}

export async function deleteProperty(id) {
  const res = await fetch(`/api/properties/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error('Failed to delete property');
  return res.json();
}

export async function getDisputes() {
  const res = await fetch('/api/disputes');
  if (!res.ok) throw new Error('Failed to fetch disputes');
  return res.json();
}

export async function getDisputeDetails(id) {
  const res = await fetch(`/api/disputes/${id}`);
  if (!res.ok) throw new Error('Failed to fetch dispute details');
  return res.json();
}

export async function getNotifications(clientId = 1) {
  const res = await fetch(`/api/notifications?clientId=${clientId}`);
  if (!res.ok) throw new Error('Failed to fetch notifications');
  return res.json();
}

export async function markNotificationAsRead(id) {
  const res = await fetch(`/api/notifications/${id}/read`, {
    method: 'PUT'
  });
  if (!res.ok) throw new Error('Failed to mark notification as read');
  return res.json();
}

export async function ingestNewspaper(formData) {
  const res = await fetch('/api/newspaper/ingest', {
    method: 'POST',
    body: formData
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed to ingest newspaper');
  }
  return res.json();
}

export async function translateText(text, targetLanguage, imagePath = '') {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, targetLanguage, imagePath })
  });
  if (!res.ok) throw new Error('Translation failed');
  return res.json();
}
