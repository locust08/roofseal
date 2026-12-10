// Sends every request unchanged to the Roofseal site script in the Workers for Platforms namespace.
export default {
  fetch(request, env) {
    return env.SITES.get("roofseal-astro").fetch(request);
  },
};
