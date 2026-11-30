import { useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { toast } from 'sonner';

import Modal from './Modal';
import { useFinance } from '../context/FinanceContext';
import { confirmarImportacaoExtrato, previewImportacaoExtrato } from '../services/financasApi';
import { formatDate } from '../utils/formatters';

const TAMANHO_MAXIMO_BYTES = 2 * 1024 * 1024;
const EXTENSOES_VALIDAS = ['.csv', '.ofx'];

const formatadorBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export default function ImportarExtratoModal({ isOpen, onClose, categories = [], onSuccess }) {
  const { refreshGamificacao } = useFinance();
  const inputArquivoRef = useRef(null);

  const [etapa, setEtapa] = useState('upload');
  const [arrastando, setArrastando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [itens, setItens] = useState([]);
  const [resumo, setResumo] = useState({
    totalLidos: 0,
    totalDuplicatas: 0,
    erros: [],
  });

  function resetarEstado() {
    setEtapa('upload');
    setArrastando(false);
    setCarregando(false);
    setItens([]);
    setResumo({ totalLidos: 0, totalDuplicatas: 0, erros: [] });
    if (inputArquivoRef.current) {
      inputArquivoRef.current.value = '';
    }
  }

  function handleFechar() {
    if (carregando) return;
    resetarEstado();
    onClose();
  }

  async function processarArquivo(arquivo) {
    if (!arquivo) return;

    const nomeLower = arquivo.name.toLowerCase();
    const extensaoValida = EXTENSOES_VALIDAS.some((ext) => nomeLower.endsWith(ext));
    if (!extensaoValida) {
      toast.error('Formato inválido. Envie apenas arquivos .csv ou .ofx.');
      return;
    }

    if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
      toast.error('O arquivo excede o limite máximo de 2 MB.');
      return;
    }

    if (arquivo.size === 0) {
      toast.error('O arquivo selecionado está vazio.');
      return;
    }

    setCarregando(true);
    try {
      const resposta = await previewImportacaoExtrato(arquivo);
      const itensNormalizados = (resposta.itens || []).map((item, indice) => ({
        idLocal: `${indice}-${item.data}-${item.valor}`,
        selecionado: !item.possivel_duplicata,
        descricao: item.descricao || '',
        valor: Number(item.valor || 0),
        tipo: item.tipo,
        data: item.data,
        metodo_pagamento: item.metodo_pagamento || 'Outro',
        categoria_id: item.categoria_id ? String(item.categoria_id) : '',
        possivel_duplicata: Boolean(item.possivel_duplicata),
      }));

      setItens(itensNormalizados);
      setResumo({
        totalLidos: resposta.total_lidos ?? itensNormalizados.length,
        totalDuplicatas: resposta.total_duplicatas ?? 0,
        erros: resposta.erros || [],
      });
      setEtapa('revisao');
    } catch (erro) {
      toast.error(erro.message || 'Não foi possível ler o extrato.');
    } finally {
      setCarregando(false);
      if (inputArquivoRef.current) {
        inputArquivoRef.current.value = '';
      }
    }
  }

  function handleArquivoSelecionado(evento) {
    const arquivo = evento.target.files?.[0];
    void processarArquivo(arquivo);
  }

  function handleDrop(evento) {
    evento.preventDefault();
    setArrastando(false);
    if (carregando) return;
    const arquivo = evento.dataTransfer.files?.[0];
    void processarArquivo(arquivo);
  }

  function alternarItem(idLocal) {
    setItens((listaAtual) =>
      listaAtual.map((item) =>
        item.idLocal === idLocal ? { ...item, selecionado: !item.selecionado } : item
      )
    );
  }

  function atualizarCampoItem(idLocal, campo, valor) {
    setItens((listaAtual) =>
      listaAtual.map((item) =>
        item.idLocal === idLocal ? { ...item, [campo]: valor } : item
      )
    );
  }

  const itensSelecionados = itens.filter((item) => item.selecionado);
  const todosSelecionados = itens.length > 0 && itensSelecionados.length === itens.length;

  function alternarTodos() {
    const novoValor = !todosSelecionados;
    setItens((listaAtual) =>
      listaAtual.map((item) => ({ ...item, selecionado: novoValor }))
    );
  }

  async function handleConfirmarImportacao() {
    if (itensSelecionados.length === 0) return;

    const itemSemCategoria = itensSelecionados.find((item) => !Number(item.categoria_id));
    if (itemSemCategoria) {
      toast.error('Selecione uma categoria para todas as transações marcadas.');
      return;
    }

    const itemSemDescricao = itensSelecionados.find((item) => !item.descricao.trim());
    if (itemSemDescricao) {
      toast.error('A descrição das transações selecionadas não pode ficar vazia.');
      return;
    }

    setCarregando(true);
    try {
      const payloadItens = itensSelecionados.map((item) => ({
        descricao: item.descricao.trim().slice(0, 150),
        valor: item.valor,
        tipo: item.tipo,
        data: item.data,
        metodo_pagamento: item.metodo_pagamento || 'Outro',
        categoria_id: Number(item.categoria_id),
      }));

      const resposta = await confirmarImportacaoExtrato(payloadItens);
      const totalImportadas = resposta?.importadas ?? payloadItens.length;

      toast.success(
        `${totalImportadas} ${totalImportadas === 1 ? 'transação importada' : 'transações importadas'} com sucesso!`
      );

      void refreshGamificacao({ notificarSubida: true });
      resetarEstado();
      onClose();
      if (onSuccess) {
        await onSuccess();
      }
    } catch (erro) {
      toast.error(erro.message || 'Erro ao confirmar importação do extrato.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleFechar}
      title={etapa === 'upload' ? 'Importar Extrato Bancário' : 'Revisar Lançamentos do Extrato'}
      maxWidthClass={etapa === 'upload' ? 'max-w-xl' : 'max-w-5xl'}
    >
      {etapa === 'upload' ? (
        <div className="space-y-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={handleDrop}
            onClick={() => !carregando && inputArquivoRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition cursor-pointer ${
              arrastando
                ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30'
                : 'border-gray-200 dark:border-slate-700 hover:border-teal-400 dark:hover:border-teal-500 bg-gray-50/70 dark:bg-slate-800/50'
            } ${carregando ? 'opacity-60 pointer-events-none' : ''}`}
          >
            <input
              ref={inputArquivoRef}
              type="file"
              accept=".csv,.ofx"
              onChange={handleArquivoSelecionado}
              className="hidden"
            />

            {carregando ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="w-9 h-9 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-bold text-gray-700 dark:text-slate-200">
                  Processando extrato e sugerindo categorias...
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-base font-bold text-gray-900 dark:text-white">
                    Clique para selecionar ou arraste seu arquivo aqui
                  </p>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                    Formatos aceitos: <span className="font-bold">.csv</span> e{' '}
                    <span className="font-bold">.ofx</span> (máximo de 2 MB)
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700/70 text-xs text-gray-600 dark:text-slate-300">
            <FileSpreadsheet className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Compatível com extratos de bancos brasileiros (Nubank, Inter, Itaú, Bradesco,
              Santander, Banco do Brasil e Caixa). Na próxima etapa você poderá revisar as
              categorias sugeridas e desmarcar possíveis duplicatas antes de salvar.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Resumo da leitura */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700">
              <p className="text-[11px] font-black uppercase tracking-wider text-gray-400 dark:text-slate-400">
                Lançamentos lidos
              </p>
              <p className="text-lg font-black text-gray-900 dark:text-white mt-0.5">
                {resumo.totalLidos}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Possíveis duplicatas
              </p>
              <p className="text-lg font-black text-amber-700 dark:text-amber-300 mt-0.5">
                {resumo.totalDuplicatas}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700">
              <p className="text-[11px] font-black uppercase tracking-wider text-gray-400 dark:text-slate-400">
                Linhas ignoradas
              </p>
              <p className="text-lg font-black text-gray-900 dark:text-white mt-0.5">
                {resumo.erros.length}
              </p>
            </div>
          </div>

          {resumo.erros.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-xs text-rose-700 dark:text-rose-300 max-h-24 overflow-y-auto space-y-1">
              <p className="font-bold">Linhas ignoradas durante a leitura:</p>
              {resumo.erros.map((mensagem, indice) => (
                <p key={indice}>• {mensagem}</p>
              ))}
            </div>
          )}

          {/* Barra selecionar todos */}
          <div className="flex items-center justify-between text-xs px-1">
            <label className="inline-flex items-center gap-2 font-bold text-gray-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={todosSelecionados}
                onChange={alternarTodos}
                disabled={itens.length === 0 || carregando}
                className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
              />
              <span>{todosSelecionados ? 'Desmarcar todos' : 'Selecionar todos'}</span>
            </label>
            <span className="text-gray-500 dark:text-slate-400 font-semibold">
              {itensSelecionados.length} de {itens.length} selecionadas
            </span>
          </div>

          {/* Tabela rolável */}
          {itens.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500 dark:text-slate-400">
              Nenhum lançamento válido encontrado neste arquivo.
            </div>
          ) : (
            <div className="border border-gray-100 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="max-h-[42vh] overflow-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-gray-50 dark:bg-slate-800 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400 border-b border-gray-100 dark:border-slate-700 z-10">
                    <tr>
                      <th className="py-2.5 px-3 w-10"></th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Data</th>
                      <th className="py-2.5 px-3 min-w-[200px]">Descrição</th>
                      <th className="py-2.5 px-3">Tipo</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Valor</th>
                      <th className="py-2.5 px-3 min-w-[170px]">Categoria</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                    {itens.map((item) => {
                      const categoriasDoTipo = categories.filter((cat) => cat.tipo === item.tipo);
                      const opcoesCategoria =
                        categoriasDoTipo.length > 0 ? categoriasDoTipo : categories;

                      return (
                        <tr
                          key={item.idLocal}
                          className={`transition ${
                            item.selecionado
                              ? 'bg-white dark:bg-zinc-900'
                              : 'bg-gray-50/70 dark:bg-slate-900/50 opacity-75'
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={item.selecionado}
                              onChange={() => alternarItem(item.idLocal)}
                              disabled={carregando}
                              className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
                            />
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap text-gray-600 dark:text-slate-300 font-medium">
                            {formatDate(item.data)}
                          </td>

                          <td className="py-2.5 px-3">
                            <div className="space-y-1">
                              <input
                                type="text"
                                maxLength={150}
                                value={item.descricao}
                                onChange={(e) =>
                                  atualizarCampoItem(item.idLocal, 'descricao', e.target.value)
                                }
                                disabled={carregando}
                                className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-teal-500/30"
                              />
                              {item.possivel_duplicata && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                                  <AlertTriangle className="w-3 h-3" />
                                  Possível duplicata
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                item.tipo === 'receita'
                                  ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {item.tipo === 'receita' ? 'Receita' : 'Despesa'}
                            </span>
                          </td>

                          <td
                            className={`py-2.5 px-3 whitespace-nowrap text-right font-black ${
                              item.tipo === 'receita'
                                ? 'text-teal-600 dark:text-teal-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatadorBRL.format(item.valor)}
                          </td>

                          <td className="py-2.5 px-3">
                            <select
                              value={item.categoria_id}
                              onChange={(e) =>
                                atualizarCampoItem(item.idLocal, 'categoria_id', e.target.value)
                              }
                              disabled={carregando}
                              className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-teal-500/30"
                            >
                              <option value="">Selecione...</option>
                              {opcoesCategoria.map((categoria) => (
                                <option key={categoria.id} value={categoria.id}>
                                  {categoria.name}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Rodapé com ações */}
          <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-3 pt-2 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={resetarEstado}
              disabled={carregando}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 font-bold text-sm transition disabled:opacity-60"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>

            <button
              type="button"
              onClick={handleConfirmarImportacao}
              disabled={itensSelecionados.length === 0 || carregando}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 text-white hover:from-teal-700 hover:to-teal-600 font-black text-sm shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" />
              {carregando
                ? 'Importando...'
                : `Importar ${itensSelecionados.length} ${
                    itensSelecionados.length === 1 ? 'transação' : 'transações'
                  }`}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
