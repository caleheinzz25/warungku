import { Accessor, Setter, Show } from "solid-js";

interface CatatNewCustomerModalProps {
  show: Accessor<boolean>;
  onClose: () => void;
  name: Accessor<string>;
  setName: Setter<string>;
  rt: Accessor<string>;
  setRt: Setter<string>;
  phone: Accessor<string>;
  setPhone: Setter<string>;
  onSubmit: (e: Event) => void;
}

export function CatatNewCustomerModal(props: CatatNewCustomerModalProps) {
  return (
    <Show when={props.show()}>
      <form class="inline-form" onSubmit={props.onSubmit}>
        <div class="inline-form-title">Tambah Pelanggan Baru</div>
        <input
          type="text"
          placeholder="Nama Pelanggan (cth: Pak RT Ahmad)"
          value={props.name()}
          onInput={(e) => props.setName(e.currentTarget.value)}
          required
        />
        <div class="inline-form-row">
          <input
            type="text"
            placeholder="RT / Blok (cth: RT 03 / Blok B4)"
            value={props.rt()}
            onInput={(e) => props.setRt(e.currentTarget.value)}
          />
          <input
            type="text"
            placeholder="No. WhatsApp"
            value={props.phone()}
            onInput={(e) => props.setPhone(e.currentTarget.value)}
          />
        </div>
        <div class="inline-form-actions">
          <button
            type="button"
            class="btn-secondary-sm"
            onClick={props.onClose}
          >
            Batal
          </button>
          <button type="submit" class="btn-primary-sm">
            Simpan Pelanggan
          </button>
        </div>
      </form>
    </Show>
  );
}
