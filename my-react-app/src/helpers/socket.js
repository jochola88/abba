import { io } from "socket.io-client";

let socket;

export function connectSocket(token) {
  // supply JWT in handshake.auth
  socket = io("http://localhost:3000", {
    withCredentials: true, // allow cookies/credentials if needed
    auth: { token },       // JWT provided at login
    transports: ["websocket"]
  });

  socket.on("connect", () => {
    console.log("[socket] connected:", socket.id);
    // Subscribe to posts (example)
    socket.emit("subscribePosts", [1]);
    socket.emit("resyncCommentsForPost", 1);
  });

  socket.on("disconnect", (reason) => {
    console.log("[socket] disconnected:", reason);
  });

  socket.on("connect_error", (err) => {
    console.error("[socket] connect_error:", err.message);
  });

  // Example handlers
  socket.on("notification", (n, ack) => {
    console.log("[notification]", n.type, n.payload);
    if (ack) {
      // confirm delivery back to server
      ack({ received: true, id: n.id });
    }
  });

  socket.on("CommentUpdated", (comment) => {
    console.log("[CommentUpdated]", comment);
  });

  socket.on("CommentLiked", (data) => {
    console.log("[CommentLiked]", data);
  });

  return socket;
}

export function getSocket() {
  return socket;
}
