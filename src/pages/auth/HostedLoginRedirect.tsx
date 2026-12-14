import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { hostedLoginURL } from '@/lib/auth';
import { setPreviewHost, useHostContext } from '@/lib/host';

export function HostedLoginRedirect() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const host = useHostContext();
  const url = hostedLoginURL(pathname);
  useEffect(() => {
    if (!host.isProductionDomain && host.previewEnabled) {
      setPreviewHost('marketing');
      navigate('/login', { replace: true });
    } else {
      window.location.replace(url);
    }
  }, [url, navigate, host.isProductionDomain, host.previewEnabled]);
  return <main className="min-h-screen grid place-items-center bg-[#F7F8F3] p-5">
    <p role="status" className="text-sm">Opening Zill Bill sign-in… <a className="underline font-semibold" href={url}>Continue to log in</a></p>
  </main>;
}
