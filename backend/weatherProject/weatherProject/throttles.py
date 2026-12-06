from rest_framework.throttling import UserRateThrottle

class GLobalThrottle(SimpleRateThrottle):
    #Limit le nombre total de requetes
    scope = 'global'
    
    def get_cache_key(self,request,view):
        return 'throttle_global'