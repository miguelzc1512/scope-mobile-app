# 📱 Scope Mobile - Aplicación Nativa (iOS & Android)

**Scope Mobile** es la versión nativa para teléfonos inteligentes del ecosistema **Scope**, construida sobre **React Native** y **Expo SDK 54**. Proporciona una experiencia móvil fluida de alto rendimiento con animaciones avanzadas, giroscopio en tiempo real para tarjetas iridiscentes, respuesta háptica, widgets y gestión de suscripciones In-App Purchases (IAP).

---

## 🗂️ Relación con el Ecosistema Scope

- **🌐 Scope Web App (`scope`):** [https://github.com/miguelzc1512/scope](https://github.com/miguelzc1512/scope)
- **📱 Scope Mobile (`scope-mobile-app`):** *(Este Repositorio)*
- **🎨 Marca & Archivos de Diseño:** Ubicados en la carpeta raíz del proyecto Scope (`/Logotipos`, `/Certificates`).

---

## 🚀 Stack Tecnológico

- **Core & Framework:** [React Native 0.81](https://reactnative.dev/) + [Expo SDK 54](https://docs.expo.dev/)
- **Enrutado:** [Expo Router v6](https://docs.expo.dev/router/introduction/) (File-based routing)
- **Estilos:** [NativeWind v4](https://www.nativewind.dev/) (Tailwind CSS adaptado a React Native)
- **Gráficos 2D/3D & Animaciones:**
  - `@shopify/react-native-skia` (Renderizado de alto rendimiento)
  - `react-native-reanimated` + `moti` (Animaciones fluidas a 60/120fps)
  - `victory-native` + `react-native-gifted-charts` + `react-native-wagmi-charts` (Gráficos interactivos)
- **Sensores & Experiencia Nativa:**
  - `expo-sensors` (Giroscopio para inclinación holográfica de tarjetas)
  - `expo-haptics` (Vibraciones y respuesta táctil nativa)
  - `expo-notifications` (Notificaciones push de cobros y alertas)
  - `expo-apple-authentication` & `@react-native-google-signin/google-signin`
- **Monetización & Suscripciones:** [RevenueCat](https://www.revenuecat.com/) (`react-native-purchases`)
- **Gestión de Estado & Cache:** [Zustand](https://zustand-demo.pmnd.rs/) + [TanStack React Query v5](https://tanstack.com/query) + `@react-native-async-storage/async-storage`
- **Backend / Persistencia:** [Firebase v12](https://firebase.google.com/) (Auth, Firestore, Cloud Functions)

---

## 🛠️ Requisitos Previos

1. **Node.js:** Versión 18.x o 20.x+
2. **Gestor de paquetes:** `npm`
3. **Expo CLI:** Instalado de forma global o mediante `npx expo`.
4. **Para desarrollo iOS:** macOS con Xcode 15+ y simulador de iOS.
5. **Para desarrollo Android:** Android Studio con Android SDK y Emulador configurado.
6. **Expo Go** en tu dispositivo físico (opcional para pruebas rápidas).

---

## 📥 Instalación y Configuración Paso a Paso

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/miguelzc1512/scope-mobile-app.git
   cd scope-mobile
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar Archivos de Entorno y Credenciales:**
   - Crear un archivo `.env` en la raíz con las credenciales de Firebase:
     ```env
     EXPO_PUBLIC_FIREBASE_API_KEY=tu_api_key
     EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
     EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu_proyecto_id
     EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
     EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
     EXPO_PUBLIC_FIREBASE_APP_ID=tu_app_id
     EXPO_PUBLIC_REVENUECAT_APPLE_KEY=tu_clave_revenuecat_ios
     EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY=tu_clave_revenuecat_android
     ```
   - Asegurar que `GoogleService-Info.plist` (para iOS) y `google-services.json` (para Android) estén presentes en las carpetas nativas si se requiere compilación nativa.

---

## 💻 Comandos de Desarrollo

- **Iniciar el servidor de desarrollo de Expo:**
  ```bash
  npx expo start
  ```
  *(Escanea el código QR desde la app Expo Go o presiona `i` para iOS o `a` para Android).*

- **Ejecutar en Simulador de iOS:**
  ```bash
  npm run ios
  ```

- **Ejecutar en Emulador de Android:**
  ```bash
  npm run android
  ```

- **Compilar cliente de desarrollo nativo (Dev Client):**
  ```bash
  npx expo run:ios
  npx expo run:android
  ```

- **Compilar Builds de Producción con EAS (Expo Application Services):**
  ```bash
  eas build --platform ios
  eas build --platform android
  ```

---

## 📦 Estructura del Proyecto

```text
scope-mobile/
├── app/                  # Enrutamiento basado en archivos (Expo Router)
│   ├── (auth)/           # Rutas de inicio de sesión y registro
│   ├── (tabs)/           # Pantallas principales de la barra de navegación
│   ├── modal.tsx         # Modales interactivos (Añadir gasto, Simulación)
│   └── _layout.tsx       # Layout raíz y proveedores de contexto
├── assets/               # Fuentes tipográficas, íconos de la app y gráficos
├── components/           # Componentes nativos UI (Tarjetas holográficas, Gráficos Skia)
├── constants/            # Colores del tema, límites y configuraciones
├── context/              # Contextos globales de React
├── services/             # Integración con Firebase, RevenueCat y Notificaciones
├── store/                # Estados globales con Zustand
├── types/                # Interfaces y tipos de TypeScript
├── app.json              # Configuración general de Expo & EAS
├── eas.json              # Perfiles de compilación EAS Build
└── tailwind.config.js    # Configuración de NativeWind
```

---
*Desarrollado para Scope Mobile Financial System*
