from rest_framework.throttling import SimpleRateThrottle

class GlobalThrottle(SimpleRateThrottle):
    #Limit le nombre total de requetes
    scope = 'global'
    
    def get_cache_key(self,request,view):
        return 'throttle_global'