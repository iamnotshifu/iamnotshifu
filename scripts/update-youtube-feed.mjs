const fs = await import("node:fs/promises");

const channelPage = await fetch("https://www.youtube.com/@iamnotshifu", {
  headers: { "user-agent": "Mozilla/5.0 (compatible; GitHubActions/1.0)" },
});
if (!channelPage.ok) throw new Error(`YouTube channel page returned ${channelPage.status}`);
const html = await channelPage.text();
const channelId = html.match(/"externalId":"(UC[a-zA-Z0-9_-]+)"/)?.[1]
  ?? html.match(/"channelId":"(UC[a-zA-Z0-9_-]+)"/)?.[1];
if (!channelId) throw new Error("Could not resolve the YouTube channel ID from @iamnotshifu");

const feedResponse = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
if (!feedResponse.ok) throw new Error(`YouTube RSS feed returned ${feedResponse.status}`);
const xml = await feedResponse.text();
const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/)?.[1];
if (!entry) throw new Error("No videos were found in the YouTube RSS feed");

function tag(name) {
  const value = entry.match(new RegExp(`<${name}>([\\s\\S]*?)<\\/${name}>`))?.[1];
  return value?.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}
const videoId = tag("yt:videoId");
const title = tag("title");
const published = tag("published");
const thumbnail = entry.match(/<media:thumbnail[^>]+url="([^"]+)"/)?.[1];
if (!videoId || !title || !thumbnail) throw new Error("The latest YouTube feed entry is missing required fields");

const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
const date = published ? new Date(published).toISOString().slice(0, 10) : "";
const safeTitle = title.replace(/[\[\]]/g, "\\$&");
const block = [
  '<div align="center">',
  `  <a href="${videoUrl}"><img src="${thumbnail}" alt="Watch: ${safeTitle}" width="480"></a>`,
  `  <p><strong><a href="${videoUrl}">${title}</a></strong></p>`,
  date ? `  <p>Latest upload · ${date}</p>` : "",
  '</div>',
].filter(Boolean).join("\n");

const readmePath = "README.md";
const readme = await fs.readFile(readmePath, "utf8");
const start = "<!-- YOUTUBE-LATEST:START -->";
const end = "<!-- YOUTUBE-LATEST:END -->";
if (!readme.includes(start) || !readme.includes(end)) {
  throw new Error("YouTube section markers are missing from README.md");
}
const updated = readme.replace(
  new RegExp(`${start}[\\s\\S]*?${end}`),
  `${start}\n${block}\n${end}`,
);
if (updated !== readme) {
  await fs.writeFile(readmePath, updated);
  console.log(`Updated README with latest video: ${title}`);
} else {
  console.log("YouTube section is already up to date");
}
