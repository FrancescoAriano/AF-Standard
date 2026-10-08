/**
 * L'ordine del top layer, deciso qui (D12): tenda del velo e cursore stanno sopra ogni `<dialog>` modale. Nel top layer
 * vince l'ultimo arrivato, quindi chi apre un dialog, o fa partire il velo, chiama questa funzione dopo, e i popover
 * con `data-top-layer` aperti tornano in cima nell'ordine del documento: la tenda, poi il cursore
 */
export function raiseTopLayer() {
  for (const element of document.querySelectorAll<HTMLElement>("[data-top-layer]:popover-open")) {
    element.hidePopover();
    element.showPopover();
  }
}
