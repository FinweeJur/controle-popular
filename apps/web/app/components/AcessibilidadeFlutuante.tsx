"use client";

/**
 * AcessibilidadeFlutuante — agrupa os widgets globais de acessibilidade que
 * ficam fora do cabeçalho de zona: a leitura em voz alta (`OuvirPagina`) e o
 * VLibras sob demanda (`VlibrasSobDemanda`).
 *
 * POR QUE UM INVÓLUCRO: o `RootLayout` já passa do limite de tamanho de função
 * do CodeScene; trocar `<OuvirPagina />` por este componente mantém a mesma
 * contagem de linhas no layout e deixa os dois widgets num lugar só.
 */

import OuvirPagina from "@/app/components/OuvirPagina";
import VlibrasSobDemanda from "@/app/components/VlibrasSobDemanda";

export default function AcessibilidadeFlutuante() {
  return (
    <>
      <OuvirPagina />
      <VlibrasSobDemanda />
    </>
  );
}
