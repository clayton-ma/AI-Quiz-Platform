export default function parseLinkHeader(linkHeader) {
  if (linkHeader) {
    const links = {};
    linkHeader.split(",").forEach((link) => {
      const match = link.match(/<([^>]+)>; rel="([^"]+)"/);
      if (match) {
        const url = match[1];
        const rel = match[2];
        links[rel] = url; // Store the full URL for each rel
      }
    });
    return links;
  }
  return {};
}
