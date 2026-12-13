// Local inference with the Hugging Face Transformers.js speech API.
import { readFileSync, writeFileSync } from 'node:fs';
import { AutoTokenizer, StyleTextToSpeech2Model, env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';

env.allowRemoteModels = false;
const { repo, pending, voice, speed } = JSON.parse(readFileSync(0, 'utf8'));
const model = await StyleTextToSpeech2Model.from_pretrained(repo, {
  dtype: 'fp32', device: 'cpu', session_options: { intraOpNumThreads: 4 }
});
const tts = new KokoroTTS(model, await AutoTokenizer.from_pretrained(repo));
for (const { text, path } of pending) {
  console.log('Heart', path);
  const clip = await tts.generate(text, { voice, speed });
  await clip.save(path);
  writeFileSync(path.replace(/\.wav$/, '.json'), JSON.stringify({
    engine: '@huggingface/transformers', voice, speed, text
  }));
}
await model.dispose();
