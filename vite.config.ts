import { defineConfig } from "vite";

export default defineConfig({
  server: {
    fs: {
      // السماح بالوصول إلى المجلدات داخل المشروع
      allow: [".."],
    },
  },
});
