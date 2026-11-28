import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import Modal from './Modal';
import { useFinance } from '../context/FinanceContext';
import { createTransaction, getCategories } from '../services/financasApi';
import { toInputDate } from '../utils/formatters';

const formularioInicial = {
  descricao: '',
  valor: '',
  tipo: 'despesa',
  categoriaId: '',
  data: toInputDate(),
  status: 'pago',
};

export default function LancamentoRapidoModal({ isOpen, onClose }) {
  const { notificarAtualizacaoTransacoes } = useFinance();

  const [categorias, setCategorias] = useState([]);
  const [carregandoCategorias, setCarregandoCategorias] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState(formularioInicial);

  useEffect(() => {
    if (!isOpen) return;

    let ativo = true;
    async function carregarCategorias() {
      setCarregandoCategorias(true);
      try {
        const lista = await getCategories();
        if (!ativo) return;

        setCategorias(lista || []);
        const primeiraDespesa = (lista || []).find((cat) => cat.tipo === 'despesa');
        setForm({
          ...formularioInicial,
          data: toInputDate(),
          categoriaId: primeiraDespesa ? String(primeiraDespesa.id) : '',
        });
      } catch {
        if (ativo) {
          toast.error('Erro ao carregar categorias para lançamento rápido.');
        }
      } finally {
        if (ativo) {
          setCarregandoCategorias(false);
        }
      }
    }

    void carregarCategorias();
    return () => {
      ativo = false;
    };
  }, [isOpen]);

  const categoriasFiltradas = categorias.filter((cat) => cat.tipo === form.tipo);

  function handleTipoChange(novoTipo) {
    const primeiraDoTipo = categorias.find((cat) => cat.tipo === novoTipo);
    setForm((atual) => ({
      ...atual,
      tipo: novoTipo,
      categoriaId: primeiraDoTipo ? String(primeiraDoTipo.id) : '',
    }));
  }

  async function handleSubmit(evento) {
    evento.preventDefault();
    if (!form.categoriaId) {
      toast.error('Selecione uma categoria.');
      return;
    }

    setSalvando(true);
    try {
      await createTransaction({
        descricao: form.descricao.trim(),
        valor: Number(form.valor),
        tipo: form.tipo,
        data: form.data,
        data_vencimento: form.data,
        status: form.status,
        categoria_id: Number(form.categoriaId),
        metodo_pagamento: 'Pix',
        is_fixed: false,
        is_recorrente: false,
        is_parcelado: false,
      });

      toast.success('Lançamento rápido registrado!');
      notificarAtualizacaoTransacoes();
      onClose();
    } catch (erro) {
      toast.error(erro.message || 'Erro ao salvar lançamento rápido.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Lançamento Rápido">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
            Descrição
          </label>
          <input
            required
            maxLength={150}
            value={form.descricao}
            onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            placeholder="Ex: Almoço, Uber, Freelance..."
            className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Valor (R$)
            </label>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.valor}
              onChange={(e) => setForm({ ...form, valor: e.target.value })}
              placeholder="0,00"
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Tipo
            </label>
            <select
              value={form.tipo}
              onChange={(e) => handleTipoChange(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
            >
              <option value="despesa">Despesa</option>
              <option value="receita">Receita</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Categoria
            </label>
            <select
              required
              disabled={carregandoCategorias}
              value={form.categoriaId}
              onChange={(e) => setForm({ ...form, categoriaId: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium disabled:opacity-60"
            >
              <option value="">
                {carregandoCategorias ? 'Carregando...' : 'Selecione'}
              </option>
              {categoriasFiltradas.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Data
            </label>
            <input
              required
              type="date"
              value={form.data}
              onChange={(e) => setForm({ ...form, data: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
            Status
          </label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-bold"
          >
            <option value="pago">Pago / Confirmado</option>
            <option value="pendente">Pendente / A Vencer</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={salvando || carregandoCategorias || categoriasFiltradas.length === 0}
          className="w-full bg-gradient-to-r from-teal-600 to-teal-500 text-white py-3 rounded-xl font-black shadow-md hover:from-teal-700 hover:to-teal-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {salvando ? 'Salvando...' : 'Salvar Lançamento'}
        </button>
      </form>
    </Modal>
  );
}
