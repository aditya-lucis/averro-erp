"""Cross-context kernels shared by every layer (config, errors, context, logging).

Nothing here may depend on a specific ERP bounded context; it is plumbing that
every layer is allowed to import.
"""
