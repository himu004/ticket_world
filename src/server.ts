import app from "./app";

const startServer = async () => {
  try {
    
    app.listen(4000, () => {
      console.log(`Server listening on PORT: 4000`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
  }
};

startServer();