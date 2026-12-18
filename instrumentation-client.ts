import { installStore } from "@/lib/pwa-install";

// El navegador puede ofrecer la instalación mucho antes de abrir «Más».
installStore.listen(window);
