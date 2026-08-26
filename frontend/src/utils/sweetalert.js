import Swal from 'sweetalert2';

export const showConfirmDialog = ({
  title = 'Apakah Anda yakin?',
  text = 'Tindakan ini tidak dapat dibatalkan.',
  icon = 'warning',
  confirmButtonText = 'Ya, Lanjutkan',
  cancelButtonText = 'Batal',
  isDanger = true,
}) => {
  const confirmBtnClass = isDanger
    ? 'px-4 py-2.5 bg-danger text-white rounded-xl text-label-sm font-label-sm hover:bg-red-600 transition-colors focus:outline-none focus:ring-2 focus:ring-danger/20 ml-3'
    : 'px-4 py-2.5 bg-primary text-white rounded-xl text-label-sm font-label-sm hover:bg-primary-container transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ml-3';

  return Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    buttonsStyling: false,
    customClass: {
      popup: 'rounded-2xl border border-outline-variant bg-white p-6 max-w-md w-full shadow-xl text-center font-body',
      title: 'font-headline text-headline-md text-on-surface mb-2 font-semibold',
      htmlContainer: 'font-body-md text-on-surface-variant mb-6 block',
      actions: 'flex justify-end w-full mt-4',
      confirmButton: confirmBtnClass,
      cancelButton: 'px-4 py-2.5 border border-outline-variant rounded-xl text-on-surface-variant text-label-sm font-label-sm hover:bg-surface-container-low transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20'
    }
  });
};
