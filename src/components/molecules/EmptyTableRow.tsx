import Button from '@mui/material/Button';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

interface EmptyTableRowProps {
  colSpan: number;
  message: string;
  // The way out, e.g. "Clear filters"; left out when there is nothing to undo.
  action?: { label: string; onClick: () => void };
}

// What a table shows when nothing matches: why, and how to get rows back.
export function EmptyTableRow({ colSpan, message, action }: EmptyTableRowProps) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} align="center" sx={{ py: 4 }}>
        <Typography color="text.secondary">{message}</Typography>
        {action && (
          <Button onClick={action.onClick} sx={{ mt: 1 }}>
            {action.label}
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}
