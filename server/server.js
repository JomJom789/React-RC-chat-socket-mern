const express = require("express");
const connectDB = require("./config/db");
const dotenv = require("dotenv");

/* -------------------------------------------------------------------------- */
/*                                   Routes                                   */
/* -------------------------------------------------------------------------- */
const userRoutes = require("./routes/userRoutes");
const chatRoutes = require("./routes/chatRoutes");
const messageRoutes = require("./routes/messageRoutes");

/* -------------------------------------------------------------------------- */
/*                              Error Middleware                              */
/* -------------------------------------------------------------------------- */
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

/* -------------------------------------------------------------------------- */
/*                                 Deployment                                 */
/* -------------------------------------------------------------------------- */
const path = require("path");

dotenv.config();

/* -------------------------------------------------------------------------- */
/*                              Connect Mongo DB                              */
/* -------------------------------------------------------------------------- */
connectDB();

const app = express();

// to accept json data
app.use(express.json()); 

/* -------------------------- Home Page for Server -------------------------- */
// app.get("/", (req, res) => {
//   res.send("API Running!");
// });

/* -------------------------------------------------------------------------- */
/*                                   Routes                                   */
/* -------------------------------------------------------------------------- */
app.use("/api/user", userRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/message", messageRoutes);

/* -------------------------------------------------------------------------- */
/*                                 Deployment                                 */
/* -------------------------------------------------------------------------- */
const __dirname1 = path.resolve();

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname1, "/frontend/build")));

  app.get("*", (req, res) =>
    res.sendFile(path.resolve(__dirname1, "frontend", "build", "index.html"))
  );
} else {
  app.get("/", (req, res) => {
    res.send("API is running..");
  });
}

/* -------------------------------------------------------------------------- */
/*                         Error Handling middlewares                         */
/* -------------------------------------------------------------------------- */
app.use(notFound);
app.use(errorHandler);

/* -------------------------------------------------------------------------- */
/*                                 Run Server                                 */
/* -------------------------------------------------------------------------- */
const PORT = process.env.PORT;

const server = app.listen(
  PORT,
  console.log(`Server running on PORT ${PORT}...`.yellow.bold)
);

/* -------------------------------------------------------------------------- */
/*                        Socket IO Frontend Connection                       */
/* -------------------------------------------------------------------------- */
const io = require("socket.io")(server, {
  pingTimeout: 60000,
  cors: {
    origin: "http://localhost:3000",
    // credentials: true,
  },
});

/* -------------------------------------------------------------------------- */
/*                                  Socket Io                                 */
/* -------------------------------------------------------------------------- */
io.on("connection", (socket) => {

  // * Log
  console.log("Connected to socket.io");
  
  /* ----------------------------- Setup Frontend ----------------------------- */
  socket.on("setup", (userData) => {
    socket.join(userData._id);
    socket.emit("connected");
  });

  /* ----------------------------- Turn Off Socket ---------------------------- */
  socket.off("setup", () => {
    console.log("USER DISCONNECTED");
    socket.leave(userData._id);
  });

  /* ------------------------------ Join the Chat ----------------------------- */
  socket.on("join chat", (room) => {
    socket.join(room);
    console.log("User Joined Room: " + room);
  });

  /* --------------------------------- Typing --------------------------------- */
  socket.on("typing", (room) => 
    socket.in(room).emit("typing")
  );

  /* ------------------------------- Stop Typing ------------------------------ */
  socket.on("stop typing", (room) => 
    socket.in(room).emit("stop typing")
  );

  /* ------------------------------ New Message ------------------------------- */
  socket.on("new message", (newMessageRecieved) => {

    var chat = newMessageRecieved.chat;

    if (!chat.users) return console.log("chat.users not defined");

    chat.users.forEach((user) => {

      // Don't send back your own message
      if (user._id == newMessageRecieved.sender._id) return;

      socket.in(user._id).emit("message recieved", newMessageRecieved);

    });

  });

});
