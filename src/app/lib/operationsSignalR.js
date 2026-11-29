import * as signalR from "@microsoft/signalr";

import { getAccessToken } from "@/app/lib/authToken";
import { refreshAccessToken } from "@/app/lib/apiClient";

function getHubUrl() {
  const baseUrl = process.env.NEXT_PUBLIC_SIGNALR_URL;

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_SIGNALR_URL tanımlanmamış.");
  }

  return `${baseUrl.replace(/\/$/, "")}/hubs/operations`;
}

async function getSignalRToken() {
  // Axios ile aynı token kaynağını kullan.
  const existingToken = getAccessToken();

  if (existingToken) {
    return existingToken;
  }

  // Sayfa yenilendiğinde token bellekte olmayabilir.
  // Refresh cookie üzerinden yeni access token al.
  return await refreshAccessToken();
}

export function createOperationsConnection({
  onWhatsAppChanged,
  onReconnected,
  onStatusChanged,
}) {
  const connection = new signalR.HubConnectionBuilder()
    .withUrl(getHubUrl(), {
      accessTokenFactory: getSignalRToken,
      withCredentials: true,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();

  connection.on("WhatsAppChanged", () => {
    onWhatsAppChanged?.();
  });

  connection.onreconnecting(() => {
    onStatusChanged?.("reconnecting");
  });

  connection.onreconnected(() => {
    onStatusChanged?.("connected");
    onReconnected?.();
  });

  connection.onclose(() => {
    onStatusChanged?.("disconnected");
  });

  return connection;
}
