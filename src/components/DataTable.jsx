import TablePagination from "@mui/material/TablePagination";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";

import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import { useState } from "react";

const statusColors = {
  Pending: "warning",
  Confirmed: "info",
  Completed: "success",
  Qualified: "success",
  "Site visit scheduled": "secondary",
  Contacted: "info",
  "On hold": "warning",
  Lost: "error",
  Active: "success",
  Closed: "success",
  Hot: "error",
  Warm: "warning",
  New: "info",
  Visited: "secondary",
  Booked: "success",
  Planning: "info",
  Review: "warning",
  "At risk": "error",
};

function DataTable({
  columns,
  rows,
  onRowUpdate,
  rowActions = [],
  pagination,
  responsive = false,
  emptyMessage = "No records to display",
}) {
  const [drafts, setDrafts] = useState({});
  const [savedRows, setSavedRows] = useState({});
  const page = Number(pagination?.page || 0);
  const rowsPerPage = Number(pagination?.rowsPerPage || 10);
  const count = Number(pagination?.count || 0);
  const updateDraft = (row, key, value) => {
    setDrafts((current) => ({
      ...current,
      [row.id]: {
        ...row,
        ...current[row.id],
        [key]: value,
      },
    }));
  };

  const updateDraftValues = (row, values) => {
    setDrafts((current) => ({
      ...current,
      [row.id]: {
        ...row,
        ...current[row.id],
        ...values,
      },
    }));
  };

  const saveDraft = async (row) => {
    const draft = drafts[row.id];
    if (!draft || !onRowUpdate) return;

    const updated = await onRowUpdate(row.id, draft);
    setSavedRows((current) => ({ ...current, [row.id]: updated }));
    setDrafts((current) => {
      const next = { ...current };
      delete next[row.id];
      return next;
    });
  };

  return (
    <>
      <TableContainer sx={{ overflowX: "auto" }}>
        <Table
          size="small"
          sx={
            responsive
              ? {
                  "& th": { fontWeight: 600, color: "text.secondary" },
                  "& th:first-of-type": { borderTopLeftRadius: 8 },
                  "& th:last-child": { borderTopRightRadius: 8 },
                  "& td": { overflowWrap: "anywhere" },
                  "& tr:hover td": { bgcolor: "#f6fafb" },
                  "@media (max-width: 899px)": {
                    display: "block",
                    "& thead": { display: "none" },
                    "& tbody": { display: "grid", gap: 1.5 },
                    "& tr": {
                      display: "block",
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 3,
                      p: 1.5,
                    },
                    "& tr td": {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                      p: "5px 0",
                      border: 0,
                      minWidth: 0,
                      position: "static",
                      boxShadow: "none",
                    },
                    "& td[data-label]::before": {
                      content: "attr(data-label)",
                      fontSize: 12,
                      color: "text.secondary",
                      flexShrink: 0,
                    },
                    "& td:last-child[data-label=Actions]": {
                      borderTop: "1px solid",
                      borderColor: "divider",
                      mt: 1,
                      pb: 0,
                    },
                    "& .MuiIconButton-root": { p: 1.25 },
                  },
                }
              : undefined
          }
        >
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  sx={{ color: "text.secondary", fontWeight: 800 }}
                >
                  {column.label}
                </TableCell>
              ))}
              {(onRowUpdate || rowActions.length > 0) && (
                <TableCell
                  align="right"
                  sx={{
                    position: { xs: "static", sm: "sticky" },
                    right: 0,
                    zIndex: 2,
                    bgcolor: "#f4f7fa",
                    minWidth: 60,
                    boxShadow: "-8px 0 12px -12px rgba(15, 23, 42, 0.45)",
                  }}
                >
                  Actions
                </TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={
                    columns.length + (onRowUpdate || rowActions.length ? 1 : 0)
                  }
                  align="center"
                  sx={{ py: 4, color: "text.secondary" }}
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
            {rows.map((originalRow) => {
              const row = { ...originalRow, ...savedRows[originalRow.id] };

              return (
                <TableRow
                  key={row.id}
                  hover
                  sx={{ "&:last-child td": { borderBottom: 0 } }}
                >
                  {columns.map((column) => {
                    const draft = drafts[row.id] || row;
                    const value = draft[column.key];
                    const renderedValue = column.render?.(value, draft);
                    const options = column.options || [];
                    const otherValue = column.otherValue || "__other__";
                    const otherSelected = Boolean(
                      draft[`${column.key}OtherSelected`],
                    );
                    const optionValues = options.map((option) =>
                      String(option.value ?? option),
                    );
                    const selectOptions =
                      value &&
                      !otherSelected &&
                      !optionValues.includes(String(value))
                        ? [{ value, label: value }, ...options]
                        : options;

                    return (
                      <TableCell
                        key={column.key}
                        data-label={
                          responsive && column !== columns[0]
                            ? column.label
                            : undefined
                        }
                        sx={{
                          minWidth: column.minWidth,
                          maxWidth: column.maxWidth,
                          verticalAlign: column.multiline ? "top" : "middle",
                          whiteSpace: column.multiline
                            ? "normal"
                            : column.key === "price" || column.key === "value"
                              ? "nowrap"
                              : undefined,
                          wordBreak: column.multiline
                            ? "break-word"
                            : undefined,
                        }}
                      >
                        {renderedValue !== undefined ? (
                          renderedValue
                        ) : column.editable && column.options ? (
                          <>
                            <Select
                              value={otherSelected ? otherValue : value || ""}
                              size="small"
                              onChange={(event) => {
                                if (event.target.value === otherValue) {
                                  updateDraftValues(row, {
                                    [column.key]: "",
                                    [`${column.key}OtherSelected`]: true,
                                  });
                                  return;
                                }
                                updateDraftValues(row, {
                                  [column.key]: event.target.value,
                                  [`${column.key}OtherSelected`]: false,
                                });
                              }}
                              sx={{ minWidth: 120 }}
                            >
                              {selectOptions.map((option) => (
                                <MenuItem
                                  key={option.value ?? option}
                                  value={option.value ?? option}
                                >
                                  {option.label ?? option}
                                </MenuItem>
                              ))}
                              {column.allowOther && (
                                <MenuItem value={otherValue}>Other</MenuItem>
                              )}
                            </Select>
                            {column.allowOther && otherSelected && (
                              <TextField
                                value={value || ""}
                                placeholder={
                                  column.otherPlaceholder || "Enter value"
                                }
                                size="small"
                                fullWidth
                                sx={{ mt: 1 }}
                                onChange={(event) =>
                                  updateDraft(
                                    row,
                                    column.key,
                                    event.target.value,
                                  )
                                }
                              />
                            )}
                          </>
                        ) : column.editable ? (
                          <TextField
                            value={value || ""}
                            size="small"
                            fullWidth={Boolean(column.multiline)}
                            multiline={Boolean(column.multiline)}
                            minRows={column.minRows}
                            maxRows={column.maxRows}
                            slotProps={{
                              htmlInput: { inputMode: column.inputMode },
                            }}
                            onChange={(event) =>
                              updateDraft(row, column.key, event.target.value)
                            }
                          />
                        ) : column.key === "status" ? (
                          <Chip
                            label={value || "Unknown"}
                            color={statusColors[value] || "default"}
                            size="small"
                            variant="outlined"
                            sx={{
                              fontWeight: 600,
                              ...(responsive && {
                                border: 0,
                                bgcolor: "#f2f5f7",
                                "&::before": {
                                  content: '""',
                                  width: 6,
                                  height: 6,
                                  bgcolor: "currentColor",
                                  borderRadius: "50%",
                                  ml: 1,
                                },
                              }),
                            }}
                          />
                        ) : (
                          value
                        )}
                      </TableCell>
                    );
                  })}
                  {(onRowUpdate || rowActions.length > 0) && (
                    <TableCell
                      align="right"
                      data-label={responsive ? "Actions" : undefined}
                      sx={{
                        position: { xs: "static", sm: "sticky" },
                        right: 0,
                        zIndex: 1,
                        bgcolor: "background.paper",
                        minWidth: 60,
                        whiteSpace: "nowrap",
                        boxShadow: "-8px 0 12px -12px rgba(15, 23, 42, 0.45)",
                      }}
                    >
                      {rowActions.map((action) => (
                        <Tooltip key={action.label} title={action.label}>
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => action.onClick(row)}
                              disabled={action.disabled?.(
                                row,
                                Boolean(drafts[row.id]),
                              )}
                              aria-label={action.label}
                            >
                              {action.icon}
                            </IconButton>
                          </span>
                        </Tooltip>
                      ))}
                      {onRowUpdate && (
                        <Tooltip title="Save row">
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => saveDraft(row)}
                              disabled={!drafts[row.id]}
                              aria-label="Save row"
                            >
                              <SaveRoundedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {pagination && (
        <TablePagination
          component="div"
          {...pagination}
          count={count}
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
          labelRowsPerPage="Rows"
          sx={{
            borderTop: "1px solid",
            borderColor: "divider",
            mt: 1,
            "& .MuiToolbar-root": {
              px: 0,
              flexWrap: "wrap",
              justifyContent: "flex-end",
            },
            "& .MuiTablePagination-actions": { ml: 1 },
            "& .MuiTablePagination-selectRoot": { mr: 1 },
          }}
        />
      )}
    </>
  );
}

export default DataTable;
