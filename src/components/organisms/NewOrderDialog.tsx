import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { OrderType } from '../../types/order';
import { orderTypeLabel } from '../../lib/orderLabels';
import type { Warehouse } from '../../types/warehouse';

interface NewOrderDialogProps {
  open: boolean;
  // Warehouses the user can write to; a transfer needs Write on both ends.
  warehouses: Warehouse[];
  defaultWarehouseUid: string;
  onClose: () => void;
  // destinationWarehouseUid: transfers only.
  onSubmit: (type: OrderType, warehouseUid: string, destinationWarehouseUid?: string) => Promise<void>;
}

export function NewOrderDialog({ open, warehouses, defaultWarehouseUid, onClose, onSubmit }: NewOrderDialogProps) {
  const [type, setType] = useState<OrderType>(OrderType.Incoming);
  const [warehouseUid, setWarehouseUid] = useState(defaultWarehouseUid);
  const [destinationUid, setDestinationUid] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setType(OrderType.Incoming);
      setWarehouseUid(defaultWarehouseUid);
      setDestinationUid('');
      setError(null);
    }
  }, [open, defaultWarehouseUid]);

  const isTransfer = type === OrderType.Transfer;
  const canTransfer = warehouses.length >= 2;
  const destinations = warehouses.filter((w) => w.uid !== warehouseUid);

  const handleWarehouseChange = (uid: string) => {
    setWarehouseUid(uid);
    // A transfer can't go to the warehouse it comes from.
    if (uid === destinationUid) setDestinationUid('');
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(type, warehouseUid, isTransfer ? destinationUid : undefined);
      onClose();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const isValid = !!warehouseUid && (!isTransfer || !!destinationUid);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>New order</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Type"
            select
            value={type}
            onChange={(e) => setType(Number(e.target.value) as OrderType)}
            helperText={canTransfer ? ' ' : 'Transfers need Write on two warehouses.'}
            fullWidth
          >
            <MenuItem value={OrderType.Incoming}>{orderTypeLabel(OrderType.Incoming)}</MenuItem>
            <MenuItem value={OrderType.Outgoing}>{orderTypeLabel(OrderType.Outgoing)}</MenuItem>
            <MenuItem value={OrderType.Transfer} disabled={!canTransfer}>
              {orderTypeLabel(OrderType.Transfer)}
            </MenuItem>
          </TextField>
          <TextField
            label={isTransfer ? 'Source warehouse' : 'Warehouse'}
            select
            value={warehouseUid}
            onChange={(e) => handleWarehouseChange(e.target.value)}
            fullWidth
          >
            {warehouses.map((w) => (
              <MenuItem key={w.uid} value={w.uid}>
                {w.name}
              </MenuItem>
            ))}
          </TextField>
          {isTransfer && (
            <TextField
              label="Destination warehouse"
              select
              value={destinationUid}
              onChange={(e) => setDestinationUid(e.target.value)}
              fullWidth
            >
              {destinations.map((w) => (
                <MenuItem key={w.uid} value={w.uid}>
                  {w.name}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!isValid || saving}>
          {saving ? 'Creating...' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
