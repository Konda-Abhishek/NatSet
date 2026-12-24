const mongoose = require("mongoose");

const { mongoUrl } = require("../config");

mongoose
  .connect(mongoUrl)
  .then(() => {
    console.log("mongodb is connected!");
  })
  .catch((err) => {
    console.log(`mongo db couldnt be connected error message: ${err}`);
  });
