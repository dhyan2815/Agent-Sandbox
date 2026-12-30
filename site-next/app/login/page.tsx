import PinForm from '@/components/PinForm';

// the tiles behind the PIN card, as on the old page
const TILES = ['#1e3a5f', '#1f4e5a', '#2b3440', '#3a414b', '#24496e', '#1b4d46', '#33415c', '#4a5562', '#8a6a2f'];

export default async function Login({ searchParams }: { searchParams: Promise<{ wrong?: string }> }) {
  const { wrong } = await searchParams;
  return (
    <main className="lock">
      <div className="bk" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => <i key={i} style={{ background: TILES[(i * 7) % 9], animationDelay: `${((i * 17) % 40) * -1.37}s` }} />)}
      </div>
      <PinForm wrong={!!wrong} />
    </main>
  );
}
