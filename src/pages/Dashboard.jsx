import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import iconeSvg from '../assets/ddmanager-icone.svg';

const formatBRL = (value) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const formatDocumentDisplay = (value) => {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [documentNumber, setDocumentNumber] = useState('');

  // Estados separados para carregamento de serviços
  const [serviceId, setServiceId] = useState('');
  const [availableServices, setAvailableServices] = useState([]);
  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [emissions, setEmissions] = useState([]);

  const handleLogout = () => {
    localStorage.removeItem('@ddmanager:token');
    navigate('/');
  };

  const fetchEmissions = async () => {
    try {
      const response = await api.get('/api/emissions/historico');
      setEmissions(response.data);
    } catch (err) {
      console.error('Erro ao carregar o histórico:', err);
    }
  };

  const fetchServices = async () => {
    setIsLoadingServices(true);
    setServicesError('');
    try {
      const response = await api.get('/api/services/');
      const lista = Array.isArray(response.data) ? response.data : [];
      setAvailableServices(lista);
      if (lista.length > 0) {
        setServiceId(String(lista[0].id));
      } else {
        setServiceId('');
      }
    } catch (err) {
      console.error('Erro ao carregar serviços:', err);
      setServicesError('Não foi possível carregar os serviços agora. Tente recarregar a página.');
      setAvailableServices([]);
      setServiceId('');
    } finally {
      setIsLoadingServices(false);
    }
  };

  useEffect(() => {
    fetchEmissions();
    fetchServices();
  }, []);

  const handleEmitir = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setFeedback(null);

    try {
      await api.post('/api/emissions/emitir', {
        service_id: Number(serviceId),
        parametros: {
          cnpj: documentNumber.replace(/\D/g, ''),
        },
      });

      setFeedback({
        type: 'success',
        message: 'Certidão solicitada. O acompanhamento aparecerá no histórico.',
      });
      setDocumentNumber('');
      fetchEmissions();
    } catch (err) {
      console.error(err);
      setFeedback({
        type: 'error',
        message: 'Não foi possível solicitar a certidão no momento. Tente novamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (emissionId, docNumber) => {
    try {
      const response = await api.get(`/api/emissions/download/${emissionId}`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `certidao_${docNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Erro ao baixar PDF:', err);
      alert('O PDF ainda não está disponível ou ocorreu um erro ao baixar.');
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* Cabeçalho */}
        <header className="flex flex-col gap-4 rounded-xl border border-slate-200 border-t-4 border-t-[#F5A623] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <img
                src={iconeSvg}
                alt=""
                aria-hidden="true"
                className="h-8 w-8 shrink-0 object-contain"
              />
              <h1 className="text-xl font-bold tracking-tight text-[#23237A]">
                CND App
              </h1>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Consulta e emissão de certidões de regularidade.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-[#B0AFEB] hover:bg-slate-50 hover:text-[#23237A] focus:outline-none focus:ring-2 focus:ring-[#23237A] focus:ring-offset-2 sm:self-center"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"
                clipRule="evenodd"
              />
            </svg>
            Sair
          </button>
        </header>

        {/* Formulário de Nova Emissão */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-[#23237A]">Nova solicitação</h2>

          <form onSubmit={handleEmitir} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label htmlFor="tipo-certidao" className="block text-sm font-medium text-slate-700">
                Tipo de certidão
              </label>
              <select
                id="tipo-certidao"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 transition-colors focus:border-[#23237A] focus:outline-none focus:ring-2 focus:ring-[#6C6BD6]"
                disabled={isLoadingServices || availableServices.length === 0}
              >
                {isLoadingServices ? (
                  <option value="">Carregando serviços...</option>
                ) : servicesError ? (
                  <option value="">Serviços indisponíveis</option>
                ) : availableServices.length === 0 ? (
                  <option value="">Nenhum serviço disponível</option>
                ) : (
                  availableServices.map((service) => (
                    <option key={service.id} value={String(service.id)}>
                      {service.name} — {formatBRL(service.unit_price)}
                    </option>
                  ))
                )}
              </select>
              {servicesError && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {servicesError}
                </p>
              )}
            </div>

            <div className="md:col-span-4">
              <label htmlFor="documento" className="block text-sm font-medium text-slate-700">
                CNPJ / CPF
              </label>
              <input
                id="documento"
                type="text"
                inputMode="numeric"
                value={formatDocumentDisplay(documentNumber)}
                onChange={(e) => setDocumentNumber(e.target.value.replace(/\D/g, '').slice(0, 14))}
                placeholder="00.000.000/0000-00"
                required
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 transition-colors focus:border-[#23237A] focus:outline-none focus:ring-2 focus:ring-[#6C6BD6]"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={isLoading || isLoadingServices || availableServices.length === 0 || !serviceId}
                className="w-full rounded-lg bg-[#23237A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2B2A8F] focus:outline-none focus:ring-2 focus:ring-[#23237A] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? 'Emitindo...' : 'Emitir'}
              </button>
            </div>
          </form>

          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {feedback.message}
            </div>
          )}
        </section>

        {/* Histórico de Emissões */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-[#23237A]">Histórico de emissões</h2>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Documento
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    PDF
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {emissions.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="px-4 py-8 text-center text-sm text-slate-600">
                      Nenhuma emissão registrada até o momento. Use o formulário acima para solicitar a primeira.
                    </td>
                  </tr>
                ) : (
                  emissions.map((emissao) => (
                    <tr key={emissao.id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                        {formatDocumentDisplay(emissao.document_number) || emissao.document_number}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            emissao.status === 'sucesso'
                              ? 'bg-emerald-100 text-emerald-800'
                              : emissao.status === 'processando'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {emissao.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {emissao.status === 'sucesso' ? (
                          <button
                            type="button"
                            onClick={() => handleDownload(emissao.id, emissao.document_number)}
                            className="rounded font-medium text-[#23237A] underline decoration-[#6C6BD6] underline-offset-4 transition-colors hover:text-[#2B2A8F] focus:outline-none focus:ring-2 focus:ring-[#6C6BD6]"
                          >
                            Baixar PDF
                          </button>
                        ) : emissao.status?.startsWith('erro') ? (
                          <span className="text-xs font-medium text-red-700">Indisponível</span>
                        ) : (
                          <span className="text-xs text-slate-500">Em processamento</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  );
}