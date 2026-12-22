// Silent Night, in C. Pitch in semitones from C5, duration in eighth notes.
const melody = [
	[7, 3], [9, 1], [7, 2], [4, 6], [7, 3], [9, 1], [7, 2], [4, 6],
	[14, 4], [14, 2], [11, 6], [12, 4], [12, 2], [7, 6],
	[9, 4], [9, 2], [12, 3], [11, 1], [9, 2], [7, 3], [9, 1], [7, 2], [4, 6],
	[9, 4], [9, 2], [12, 3], [11, 1], [9, 2], [7, 3], [9, 1], [7, 2], [4, 6],
	[14, 4], [14, 2], [17, 3], [14, 1], [11, 2], [12, 6], [16, 6],
	[12, 3], [7, 1], [4, 2], [7, 3], [5, 1], [2, 2], [0, 12],
];

export function musicBox() {
	let audio: AudioContext | undefined;

	// Use the audio clock so hiding the page pauses notes and rests together.
	function play(ctx: AudioContext) {
		let start = ctx.currentTime;
		for (const [pitch, beats] of melody) {
			const note = ctx.createOscillator();
			const volume = ctx.createGain();
			note.frequency.value = 523.25 * 2 ** (pitch / 12);
			volume.gain.setValueAtTime(0, start);
			volume.gain.linearRampToValueAtTime(0.07, start + 0.012);
			volume.gain.exponentialRampToValueAtTime(0.0001, start + 2.3);
			note.connect(volume).connect(ctx.destination);
			note.start(start);
			note.stop(start + 2.3);
			start += beats * 0.32;
		}
		const end = ctx.createConstantSource();
		end.onended = () => {
			if (ctx === audio) play(ctx);
		};
		end.start();
		end.stop(start);
	}

	document.addEventListener('visibilitychange', () => {
		if (document.hidden) audio?.suspend();
		else audio?.resume();
	});
	return () => {
		if (audio) {
			audio.close();
			audio = undefined;
			return false;
		}
		audio = new AudioContext();
		play(audio);
		return true;
	};
}
