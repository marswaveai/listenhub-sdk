/**
 * ListenHub Voice types for {@link ListenHubClient} (camelCase).
 *
 * Source of truth: listenhub-api-server `src/openapi-controllers/seed-audio.ts`,
 * `src/service/seed-audio/{request,index}.ts`, and `api-docs/listenhub.yaml`.
 * The public generation, task and output-recovery endpoints are modeled here; `/v1/listenhub-voice/voices` and
 * `/v1/listenhub-voice/estimate-credits` are intentionally not part of the SDK surface.
 */

/** New tasks default to 1.5; select 1.0 explicitly to use the older model. */
export type ListenHubVoiceModel = 'listenhub-voice-1.5' | 'listenhub-voice-1.0';

/** Non-create modes require Seed Audio 1.5. */
export type ListenHubVoiceMode = 'create' | 'reference_video' | 'dubbing' | 'separate';

export type ListenHubVoiceInclude =
	| 'video_url'
	| 'subtitles.srt'
	| 'subtitles.jsonl'
	| 'subtitles_source.srt'
	| 'subtitles_source.jsonl';

export interface ListenHubVoiceDubbing {
	targetLanguage: string;
	/** UTF-8 SRT, cues up to 15 seconds. Mutually exclusive with glossaries. */
	customSubtitle?: {format: 'srt'; url: string};
	glossaries?: Array<{source: string; target: string}>;
	dialogueEnhancement?: 'off' | 'low' | 'medium' | 'high';
}

export interface ListenHubVoiceModeParams {
	mode?: ListenHubVoiceMode;
	/** Required for reference_video and dubbing. MP4/MOV, 4–360 seconds, up to 200 MB. */
	video?: {url: string};
	/** Required for separate. WAV/MP3, 2–360 seconds, up to 90 MB. */
	sourceAudio?: {url: string};
	dubbing?: ListenHubVoiceDubbing;
	include?: ListenHubVoiceInclude[];
}

export interface ListenHubVoiceOutput {
	type: 'audio' | 'video' | 'subtitle';
	url: string;
	format: string;
	name?: string;
	/** Multiple outputs can have the same track type. */
	trackType?: string;
	/** Playback duration in seconds, when known. */
	duration?: number;
}

/**
 * Public task statuses. The internal `pending_payment` state is never exposed —
 * the server maps it to `generating`.
 */
export type ListenHubVoiceTaskStatus =
	| 'pending'
	| 'generating'
	| 'uploading'
	| 'success'
	| 'failed';

/** Output audio container/codec. Defaults to `mp3` server-side. */
export type ListenHubVoiceFormat = 'mp3' | 'wav' | 'pcm' | 'ogg_opus';

/**
 * A single voice element (one item of the `voices` array). Either:
 * - `{type: 'speaker', id}` — a registered voice: `id` is a ListenHub public
 *   `speakerInnerId` or an official platform `voice_type` (resolved server-side).
 * - `{type: 'reference', url}` — a custom reference audio URL to clone.
 */
export type ListenHubVoiceVoice = {type: 'speaker'; id: string} | {type: 'reference'; url: string};

/**
 * Reference image input for end-to-end image-to-audio. `url`/`data` are mutually
 * exclusive (exactly one). Mutually exclusive with `voices`.
 */
export interface ListenHubVoiceImageInput {
	/** Remote image URL (http/https). */
	url?: string;
	/** Base64-encoded image data. */
	data?: string;
}

export interface ListenHubVoiceConfig {
	/** Speech rate, range [-50, 100]. */
	speechRate?: number;
	/** Loudness rate, range [-50, 100]. */
	loudnessRate?: number;
	/** Pitch rate, range [-12, 12]. */
	pitchRate?: number;
	/** Output format. Defaults to `mp3`. */
	format?: ListenHubVoiceFormat;
	/** Ogg/Opus output requires 48000 Hz. */
	sampleRate?: 8000 | 16000 | 24000 | 32000 | 44100 | 48000;
}

/**
 * Parameters for creating a ListenHub Voice generation task.
 *
 * Constraints (enforced server-side):
 * - `text`: required except dubbing, where it must be omitted; app limit 1400 chars.
 * - `voices`: optional, up to 6 on 1.5 or 3 on 1.0; create/reference_video only. For multi-voice (>1), every item must be a `reference`
 *   (or a library reference-audio voice) — an official platform `voice_type` only
 *   works for single voice. Mutually exclusive with `image`.
 * - `image`: at most one image (`url` or `data`). Mutually exclusive with `voices`.
 * - `durationHint`: 1–360 seconds on 1.5, 1–110 on 1.0.
 * - Dubbing/separation do not support speech, pitch or loudness transforms.
 */
export interface CreateListenHubVoiceParams extends ListenHubVoiceModeParams {
	model?: ListenHubVoiceModel;
	text?: string;
	voices?: ListenHubVoiceVoice[];
	image?: ListenHubVoiceImageInput;
	audioConfig?: ListenHubVoiceConfig;
	durationHint?: number;
	watermark?: boolean;
}

export interface CreateListenHubVoiceResponse {
	taskId: string;
	status: ListenHubVoiceTaskStatus;
}

/**
 * Response-side reference image shape (sanitized). Never contains base64 `data`:
 * the server returns only `url` and/or `hasData` plus an optional `thumbnailUrl`.
 */
export interface ListenHubVoiceImageResponse {
	url?: string;
	hasData?: boolean;
	thumbnailUrl?: string;
}

/**
 * A ListenHub Voice task as returned by detail and list endpoints (same shape).
 * `audioUrl` is only present when `status === 'success'`.
 */
export interface ListenHubVoiceTaskDetail {
	id: string;
	status: ListenHubVoiceTaskStatus;
	model: string;
	mode?: ListenHubVoiceMode;
	params: ListenHubVoiceModeParams & {
		text: string;
		voices?: ListenHubVoiceVoice[];
		image?: ListenHubVoiceImageResponse;
		audioConfig?: ListenHubVoiceConfig;
		durationHint?: number;
		watermark?: boolean;
	};
	/** Only exposed when `status === 'success'`. */
	audioUrl?: string;
	audioDuration?: number;
	outputs?: ListenHubVoiceOutput[];
	/** Billing seconds; for separation this sums the duration of all output tracks. */
	billableDuration?: number;
	/** Recover existing generated files without another paid generation. */
	retryableOutput?: boolean;
	creditCharged: number;
	creditRefunded: number;
	errorMessage?: string;
	errorCode?: string;
	createdAt: number;
	updatedAt: number;
}

/** List items share the same shape as the detail response. */
export type ListenHubVoiceTaskListItem = ListenHubVoiceTaskDetail;

export interface ListListenHubVoiceTasksParams {
	page?: number;
	pageSize?: number;
	status?: ListenHubVoiceTaskStatus;
	keyword?: string;
}

export interface ListListenHubVoiceTasksResponse {
	items: ListenHubVoiceTaskListItem[];
	page: number;
	pageSize: number;
	total: number;
}
