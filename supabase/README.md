# Configuración de Supabase para IOE-Colab

Esta guía detalla los pasos para desplegar la infraestructura de backend en Supabase y conectar la aplicación React.

## 1. Crear Proyecto en Supabase

1.  Ve a [supabase.com](https://supabase.com) e inicia sesión.
2.  Haz clic en **"New Project"**.
3.  Selecciona tu organización.
4.  **Name:** `ioe-colab-db`
5.  **Database Password:** Genera una segura y guárdala.
6.  **Region:** Selecciona la más cercana a tus usuarios (ej. Europe West).
7.  Haz clic en **"Create new project"**.

## 2. Ejecutar Scripts SQL

Una vez que el proyecto esté creado (tarda unos minutos):

1.  Ve a la sección **SQL Editor** (icono de terminal en la barra lateral izquierda).
2.  Haz clic en **"New query"**.
3.  Copia y pega el contenido del archivo `supabase/full_schema.sql.txt` (si existe) o ejecuta los scripts numerados en orden:
    *   `19_cleanup_social.sql.txt` (Si vienes de una versión anterior, para limpiar tablas).
    *   `full_schema.sql.txt` (Crea la estructura base).
    *   `20_admin_user_management.sql.txt` (Permisos de administración).

## 3. Configurar Autenticación (Google OAuth) - REQUERIDO

Para que el login funcione, debes configurar Google como proveedor:

### Paso A: Google Cloud Console
1.  Ve a [Google Cloud Console](https://console.cloud.google.com/).
2.  Crea un nuevo proyecto o selecciona uno existente.
3.  Busca **"OAuth consent screen"** y configúralo como **External**. Rellena los datos obligatorios.
4.  Ve a **Credentials** -> **Create Credentials** -> **OAuth client ID**.
5.  Application type: **Web application**.
6.  **Authorized redirect URIs**: Necesitas la URL de Supabase. Ve a tu Dashboard de Supabase -> Authentication -> Providers -> Google -> Copia la "Callback URL (for OAuth)". Pégala aquí.
    *   *Ejemplo:* `https://<tu-project-id>.supabase.co/auth/v1/callback`
7.  Crea y copia el **Client ID** y el **Client Secret**.

### Paso B: Supabase Dashboard
1.  Ve a **Authentication** -> **Providers**.
2.  Selecciona **Google**.
3.  Activa el interruptor **Enable Sign in with Google**.
4.  Pega el **Client ID** y **Client Secret**.
5.  Haz clic en **Save**.

### Paso C: URL de Redirección (Localhost)
1.  Ve a **Authentication** -> **URL Configuration**.
2.  Asegúrate de que en **Site URL** o en **Redirect URLs** esté añadida la dirección local donde corre tu app:
    *   `http://localhost:5173` (Puerto por defecto de Vite)

## 4. Conectar la Aplicación React

1.  En la raíz del proyecto React, instala la librería cliente de Supabase (si no está):
    ```bash
    npm install @supabase/supabase-js
    ```

2.  Crea/Edita el archivo `.env` en la raíz del proyecto:
    ```env
    VITE_SUPABASE_URL=https://<tu-project-id>.supabase.co
    VITE_SUPABASE_ANON_KEY=<tu-anon-key>
    ```
    *(Encuentra estos valores en Project Settings -> API)*.

## 5. Verificación

1.  Arranca la app (`npm run dev`).
2.  Haz clic en "Entrar con Google".
3.  Deberías poder autenticarte y ser redirigido a la pantalla de Perfil.
