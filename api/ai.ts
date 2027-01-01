export default {
  async fetch() {
    return Response.json(
      { error: 'AI setup is not complete yet.' },
      { status: 503 }
    );
  },
};
