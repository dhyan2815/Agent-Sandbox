import PinForm from '@/components/PinForm';
import Tiles from '@/components/Tiles';

export default async function Login({ searchParams }: { searchParams: Promise<{ wrong?: string }> }) {
  const { wrong } = await searchParams;
  return (
    <main className="lock">
      <Tiles />
      <PinForm wrong={!!wrong} />
    </main>
  );
}
