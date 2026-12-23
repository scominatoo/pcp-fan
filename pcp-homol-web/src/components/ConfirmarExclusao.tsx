import { useState } from 'react';

/**
 * Botão de exclusão em dois cliques: "Excluir" → "Confirmar exclusão? [Sim, excluir] [Cancelar]".
 * Evita window.confirm (bloqueia a página e não segue o visual do sistema).
 */
export function ConfirmarExclusao({
  rotulo = 'Excluir',
  pergunta = 'Confirmar exclusão?',
  pendente = false,
  onConfirmar,
}: {
  rotulo?: string;
  pergunta?: string;
  pendente?: boolean;
  onConfirmar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);

  if (!confirmando) {
    return (
      <button type="button" className="btn btn-danger" onClick={() => setConfirmando(true)}>
        {rotulo}
      </button>
    );
  }
  return (
    <span className="confirmar-exclusao" role="group" aria-label={pergunta}>
      {pergunta}
      <button
        type="button"
        className="btn btn-sm btn-danger confirmar"
        disabled={pendente}
        onClick={onConfirmar}
      >
        {pendente ? 'Excluindo…' : 'Sim, excluir'}
      </button>
      <button type="button" className="btn btn-sm" disabled={pendente} onClick={() => setConfirmando(false)}>
        Cancelar
      </button>
    </span>
  );
}
