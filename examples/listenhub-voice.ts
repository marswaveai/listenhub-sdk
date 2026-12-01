// Generate audio with listenhub-voice-1.5, poll for the result, and list recent tasks.
//
// Run: pnpm exec tsx examples/listenhub-voice.ts

import {login} from './_login.js';

const client = await login();

// --- Create task (single voice) ---
// `voices[].id` is a ListenHub speakerInnerId or an official platform voice_type.
// text <= 1400 chars; durationHint 1-360 on 1.5 (1-110 on 1.0). `voices` and `image` are mutually exclusive.
const task = await client.createListenHubVoice({
	text: '欢迎收听 ListenHub，今天我们聊聊 ListenHub Voice 的用法。',
	voices: [{type: 'speaker', id: 'zh_female_wanwanxiaohe_moon_bigtts'}],
	audioConfig: {format: 'mp3'},
});
console.log(`Task created: ${task.taskId} (${task.status})`);

// --- Image-to-audio variant (mutually exclusive with `voices`) ---
// const imageTask = await client.createListenHubVoice({
// 	text: '为这张图配一段旁白。',
// 	image: {url: 'https://example.com/scene.jpg'},
// });

// --- Poll until done ---
let detail = await client.getListenHubVoiceTask(task.taskId);
while (detail.status !== 'success' && detail.status !== 'failed') {
	await sleep(5_000);
	detail = await client.getListenHubVoiceTask(task.taskId);
	console.log(`Status: ${detail.status}`);
}

if (detail.status === 'success') {
	console.log(`Audio URL: ${detail.audioUrl}`);
	console.log(`Duration: ${detail.audioDuration}s`);
} else {
	console.error(`ListenHub Voice generation failed: ${detail.errorMessage ?? 'unknown error'}`);
}

// --- List recent tasks ---
const list = await client.listListenHubVoiceTasks({page: 1, pageSize: 5});
console.log(`\nRecent ListenHub Voice tasks:`);
for (const item of list.items) {
	console.log(`  ${item.id} ${item.status}`);
}

function sleep(ms: number) {
	return new Promise((r) => setTimeout(r, ms));
}
