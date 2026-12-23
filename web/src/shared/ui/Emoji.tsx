/** Emoji 3D của Microsoft (Fluent Emoji, MIT), giống nhau trên mọi máy. */
const FILES: Record<string, string> = { '👍': 'like', '❤️': 'heart', '😂': 'joy', '👏': 'clap', '😮': 'wow', '🎉': 'party', '✋': 'hand' }

export function Emoji({ char }: { char: string }) {
  return <img className="emoji" src={`/emoji/${FILES[char]}.png`} alt={char} draggable={false} />
}
