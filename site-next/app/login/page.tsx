import PinForm from '@/components/PinForm';

export default async function Login({ searchParams }: { searchParams: Promise<{ wrong?: string }> }) {
  const { wrong } = await searchParams;
  return (
    <main className="lock">
      <PinForm wrong={!!wrong} />
    </main>
  );
}
