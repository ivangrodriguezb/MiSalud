import * as webpush from "web-push";

export type PushSubscriptionRecord = {
  id?: string;
  user_id?: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent?: string | null;
};

export function configurarWebPush(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

export async function enviarWebPush(subscription: PushSubscriptionRecord, payload: Record<string, unknown>) {
  await webpush.sendNotification({
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.p256dh, auth: subscription.auth },
  }, JSON.stringify(payload));
}

export function suscripcionCaducada(error: unknown) {
  return typeof error === "object" && error !== null && "statusCode" in error
    && (error.statusCode === 404 || error.statusCode === 410);
}
