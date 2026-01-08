// console.log("Hello via Bun!");

import index from "../public/index.html";

type WebSocketData = {
  channelId: string;
  xToken: string;
  session: Session;
};

type Session = {
  id: number;
  sessionId: string;
};

const server = Bun.serve({
  port: 3100,
  routes: {
    // "/": new Response("Hello World"),
    "/": index,
  },
  fetch(req, server) {
    const cookies = new Bun.CookieMap(req.headers.get("cookie")!);
    const channelId = new URL(req.url).searchParams.get("channelId") || "";
    // console.log({ channelId });
    const xToken = cookies.get("X-Token");
    const session = cookies.get("session")
      ? JSON.parse(cookies.get("session")!)
      : {};

    console.log({ xToken, session });

    if (!xToken || !session) {
      return new Response(
        "No se pudo establecer la conexión: token o sesión faltante",
        {
          status: 401,
        }
      );
    }

    const upgradeResult = server.upgrade(req, {
      data: {
        channelId: channelId,
        xToken: xToken,
        session: session,
      },
    });

    if (!upgradeResult) {
      return new Response("No se pudo establecer la conexión", {
        status: 500,
      });
    }

    return undefined;

    // upgrade the request to a WebSocket
    // if (server.upgrade(req)) {
    //   return; // do not return a Response
    // }
    // return new Response("Upgrade failed", { status: 500 });
  },
  websocket: {
    data: {} as WebSocketData,

    // accion que se ejecuta cuando se recibe un mensaje
    message(ws, message) {
      // console.log("ws", ws);
      // console.log("message", message);
      // console.log(ws.data.channelId);

      // el publish sirve para que mandemos un mensaje a todos los clientes conectados a una sala
      // el send solo sirve para mandar un mensaje a un cliente en particular que acaba de emitir un mensaje
      ws.publish("general-channel", message);
      // ws.send(message.toString().toUpperCase());
    }, // a message is received

    // accion que se ejecuta cuando se conecta un cliente
    open(ws) {
      console.log("Cliente conectado");

      // ni bien se conecta un cliente, se le suscribe a la sala general
      ws.subscribe("general-channel");
    }, // a socket is opened

    // accion que se ejecuta cuando se desconecta un cliente
    close(ws, code, message) {
      console.log("Cliente desconectado");
    }, // a socket is closed

    // Se ejecuta cuando el buffer de escritura del socket se vacia y puede aceptar mas datos.
    // Util para controlar backpressure cuando se envian grandes volumenes de informacion.
    // es dificil saturar el buffer de escritura, por lo que no es necesario implementarlo por el momento.
    // drain(ws) {}, // the socket is ready to receive more data
  }, // handlers
});

console.log(`Server is running on ${server.url}	`);
