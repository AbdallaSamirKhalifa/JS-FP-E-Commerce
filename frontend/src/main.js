// The only job of this file: start the app. Nothing else belongs here.
import "./styles.css";
import { startApp } from "./app.js";

startApp();

// Parcel's hot reload: keep the page alive while you edit.
if (module.hot) {
  module.hot.accept();
}
