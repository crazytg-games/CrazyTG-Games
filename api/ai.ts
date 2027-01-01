
export default {
  async fetch(request: Request) {
    if (request.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405 }
      );
    }

    try {
      const apiKey = process.env.FIREBASE_WEB_API_KEY;
      const ownerUid = process.env.CRAZYTG_OWNER_UID;

      if (!apiKey || !ownerUid) {
        return Response.json(
          { error: "Server configuration missing" },
          { status: 500 }
        );
      }

      const body = await request.json();
      const idToken = body?.idToken;

      if (
        typeof idToken !== "string" ||
        idToken.length === 0 ||
        idToken.length > 8192
      ) {
        return Response.json(
          { error: "Invalid login token" },
          { status: 401 }
        );
      }

      const firebaseResponse = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ idToken }),
        }
      );

      if (!firebaseResponse.ok) {
        return Response.json(
          { error: "Authentication failed" },
          { status: 401 }
        );
      }

      const firebaseData = await firebaseResponse.json();
      const user = firebaseData.users?.[0];

      if (!user || user.localId !== ownerUid || user.disabled) {
        return Response.json(
          { error: "Owner access denied" },
          { status: 403 }
        );
      }

      return Response.json({
        success: true,
        message: "Owner verified",
      });
    } catch {
      return Response.json(
        { error: "Invalid request" },
        { status: 400 }
      );
    }
  },
};
