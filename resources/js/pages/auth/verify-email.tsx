import AuthLayout from '@/layouts/auth-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

export default function VerifyEmail({ status }: { status?: string }) {
  const { post, processing } = useForm({});

  const submit: FormEventHandler = (e) => {
    e.preventDefault();

    post(route('verification.send'));
  };

  return (
    <AuthLayout title="Verify email" description="Please verify your email address by clicking on the link we just emailed to you.">
      <Head title="Email verification" />

      {status === 'verification-link-sent' && (
        <p className="border-teal text-teal-dark m-0 mb-6 border px-4 py-3 text-center text-[13px] font-semibold">
          A new verification link has been sent to the email address you provided during registration.
        </p>
      )}

      <form onSubmit={submit} className="text-center">
        <button
          type="submit"
          disabled={processing}
          className="rounded-site-button bg-ink hover:bg-ink-2 inline-flex w-full items-center justify-center gap-2 border border-transparent px-[21px] py-[14px] text-[13px] font-bold text-white transition-colors disabled:opacity-50"
        >
          {processing && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          Resend verification email
        </button>

        <p className="text-ink-muted m-0 mt-6 text-[12px]">
          <Link href={route('logout')} method="post" className="text-teal-dark hover:text-coral font-bold underline underline-offset-4">
            Log out
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
