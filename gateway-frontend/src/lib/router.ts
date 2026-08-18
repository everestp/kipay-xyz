import {
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';

export function useRouter() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<Record<string, string>>();

  return {
    route: location.pathname,
    params,
    navigate,
  };
}
