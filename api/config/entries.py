from requestlogs import entries
from requestlogs import utils


class DRFRequestHandler(entries.RequestHandler):
    @property
    def data(self):
        try:
            return utils.remove_secrets(self.request.data)
        except TypeError:
            return self.request.data


class RequestLogEntry(entries.RequestLogEntry):
    drf_request_handler = DRFRequestHandler
